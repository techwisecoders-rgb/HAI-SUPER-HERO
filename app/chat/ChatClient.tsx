"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import Cookies from "js-cookie";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { useKeyboardAwareInput } from "@/lib/use-keyboard-aware-input";
import { SESSION_COOKIE, APP_USER_COOKIE, APP_EMAIL_COOKIE } from "@/lib/cookies";
import { useAuth, notifyAuthChanged } from "@/lib/use-auth";
import { CONTACT } from "@/content";
import type { Message, ContactSettings } from "@/types";
import { ThinkingIndicator, STATUS_INTERVAL_MS, STATUS_MESSAGES } from "@/components/ThinkingIndicator";
import PortalMenu from "@/components/PortalMenu";
import {
  fireDesktopNotification,
  registerNotificationServiceWorker,
} from "@/lib/notifications";
import {
  evaluateSpecialReplies,
  type SpecialReplyState,
} from "@/lib/chat-auto-replies";
import styles from "./page.module.css";

function formatTime(d: Date | string): string {
  const date = typeof d === "string" ? new Date(d) : d;
  const h24 = date.getHours();
  const m = date.getMinutes().toString().padStart(2, "0");
  const ampm = h24 >= 12 ? "pm" : "am";
  const h = (h24 % 12 || 12).toString().padStart(2, "0");
  return `${h}:${m} ${ampm}`;
}

async function ensureServerSession(): Promise<string | null> {
  const existing = Cookies.get(SESSION_COOKIE);
  if (existing && /^[0-9a-f-]{36}$/i.test(existing)) return existing;
  try {
    const r = await fetch("/api/session", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "bootstrap" }),
    });
    if (r.ok) {
      const { sessionId } = (await r.json()) as { sessionId?: string };
      if (sessionId) {
        Cookies.set(SESSION_COOKIE, sessionId, { expires: 365, sameSite: "lax", path: "/" });
        return sessionId;
      }
    }
  } catch {}
  return null;
}

export default function ChatClient() {
  return (
    <Suspense fallback={<main className={styles.shell} />}>
      <ChatInner />
    </Suspense>
  );
}

function ChatInner() {
  const router = useRouter();
  const params = useSearchParams();
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [thinkingCycle, setThinkingCycle] = useState<{
    segments: Array<{ userMessageId: string; startIndex: number }>;
    totalShown: number;
  }>({ segments: [], totalShown: 0 });
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [contact, setContact] = useState<ContactSettings>({ phone: CONTACT.phone, whatsapp: CONTACT.whatsapp });
  const [portalOpen, setPortalOpen] = useState(false);
  const [infoDismissed, setInfoDismissed] = useState(false);
  const listRef = useRef<HTMLDivElement | null>(null);
  const barRef = useKeyboardAwareInput<HTMLDivElement>();
  const specialReplyStateRef = useRef<SpecialReplyState>({ hasMessagedBefore: false, workCompletions: 0 });

  const isNewChat = params.get("new") === "1";
  useEffect(() => {
    if (isNewChat) setMessages([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isNewChat]);

  const appendLocalAutoReplies = useCallback(
    (list: Message[], userText: string): Message[] => {
      const replies = evaluateSpecialReplies(list, userText, specialReplyStateRef.current, new Date());
      if (replies.length === 0) return list;
      const nowIso = new Date().toISOString();
      const additions: Message[] = replies.map((text) => ({
        id: `local-auto-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        session_id: sessionId ?? "",
        sender_type: "auto",
        admin_id: null,
        text,
        created_at: nowIso,
      }));
      return [...list, ...additions];
    },
    [sessionId],
  );

  // Keep a ref to the latest appendLocalAutoReplies so the Supabase realtime
  // effect can always call the current version without listing it as a
  // reactive dependency (which would cause the effect — and its channel
  // subscription — to tear down and re-run on every sessionId change).
  const appendLocalAutoRepliesRef = useRef(appendLocalAutoReplies);
  useEffect(() => {
    appendLocalAutoRepliesRef.current = appendLocalAutoReplies;
  });

  useEffect(() => {
    let cancelled = false;
    fetch("/api/contact")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (cancelled || !d?.contact) return;
        setContact({
          phone: d.contact.phone ?? CONTACT.phone,
          whatsapp: d.contact.whatsapp ?? CONTACT.whatsapp,
        });
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const shell = document.querySelector(`.${styles.shell}`) as HTMLElement | null;
    const list = document.querySelector(`.${styles.list}`) as HTMLElement | null;
    if (!shell || !list) return;
    if (theme === "dark") {
      shell.style.background = "#000000";
      list.style.background = "#000000";
    } else {
      shell.style.background = "#f0f4f8";
      list.style.background = "#e8eef4";
    }
  }, [theme, messages.length]);

  const logout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // ignore network errors
    }
    Cookies.remove(APP_USER_COOKIE, { path: "/" });
    Cookies.remove(APP_EMAIL_COOKIE, { path: "/" });
    Cookies.remove(SESSION_COOKIE, { path: "/" });
    notifyAuthChanged();
    router.refresh();
  }, [router]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const sid = await ensureServerSession();
      if (!cancelled) setSessionId(sid);
    })();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    void registerNotificationServiceWorker();
  }, []);

  useEffect(() => {
    if (!sessionId) return;
    const supabase = getBrowserSupabase();
    let mounted = true;

    const refetch = async () => {
      const r = await fetch(`/api/messages/${sessionId}`);
      if (!r.ok || !mounted) return;
      const data = (await r.json()) as { messages: Message[] };
      const fresh = data.messages ?? [];

      const last = fresh.at(-1);
      if (last) {
        if (last.sender_type === "admin") setThinking(false);
        else if (last.sender_type === "user") setThinking(true);
      }
      specialReplyStateRef.current.hasMessagedBefore = fresh.some((m) => m.sender_type === "user");
      specialReplyStateRef.current.workCompletions = fresh.filter(
        (m) =>
          m.sender_type === "user" &&
          (m.text.toLowerCase().includes("work is successfully completed") ||
            m.text.toLowerCase().includes("first work is successfully completed")),
      ).length;

      // Use a functional updater with dedup-by-id so calling refetch()
      // multiple times (mount + visibilitychange) never causes a re-render
      // when nothing has actually changed.
      setMessages((prev) => {
        const known = new Set(prev.map((m) => m.id));
        const additions = fresh.filter((m) => !known.has(m.id));
        if (additions.length === 0) return prev;
        return [...prev, ...additions].sort((a, b) =>
          a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : 0,
        );
      });
    };

    refetch();

    // Helper to build the realtime INSERT handler. Extracted so the same
    // logic is shared between the initial subscription and the re-subscribe
    // on visibility change. Uses appendLocalAutoRepliesRef.current so it
    // always calls the latest version without being a reactive dependency.
    const makeInsertHandler = () => (payload: { new: unknown }) => {
      const m = payload.new as Message;
      setMessages((prev) => {
        if (prev.some((x) => x.id === m.id)) return prev;
        if (m.sender_type === "user") return appendLocalAutoRepliesRef.current([...prev, m], m.text);
        return [...prev, m];
      });
      if (m.sender_type !== "user") {
        const preview = m.text.length > 120 ? m.text.slice(0, 117) + "…" : m.text;
        const title =
          m.sender_type === "admin" ? "New reply from HAI SUPER HERO" : "HAI SUPER HERO auto-reply";
        void fireDesktopNotification(title, preview, { tag: `hai-chat-${m.id}`, url: "/chat" });
      }
      if (m.sender_type === "admin") setThinking(false);
    };

    let channel = supabase
      .channel(`room-${sessionId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `session_id=eq.${sessionId}` }, makeInsertHandler())
      .subscribe();

    const onVisible = () => {
      if (document.visibilityState === "visible") {
        supabase.removeChannel(channel);
        channel = supabase
          .channel(`room-${sessionId}`)
          .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `session_id=eq.${sessionId}` }, makeInsertHandler())
          .subscribe();
        void refetch();
      }
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      mounted = false;
      document.removeEventListener("visibilitychange", onVisible);
      supabase.removeChannel(channel);
    };
  }, [sessionId]); // appendLocalAutoReplies removed — accessed via ref instead

  // ── Polling fallback ────────────────────────────────────────────────────
  //
  // Supabase Realtime relies on a WebSocket connection. In practice, those
  // connections get dropped or silently go stale in many real-world
  // scenarios: corporate proxies that strip `wss://`, browser background-tab
  // throttling, server-side RLS denying the realtime subscription, or a
  // long-lived tab that simply hasn't received a keepalive.
  //
  // In THIS project in particular, the `messages` table is locked down by
  // RLS — anon clients are explicitly denied SELECT on it (see
  // supabase/migrations/0001_schema.sql `messages_anon_select`). Realtime
  // applies the same row-level policies, so the browser realtime channel
  // receives NO INSERT events for anonymous visitors regardless of
  // WebSocket availability. The polling loop below is therefore the only
  // path that actually delivers new messages to the chat UI — realtime
  // is essentially a no-op here. We keep the realtime subscription
  // because it costs nothing and would "just work" if the RLS policy is
  // ever relaxed.
  //
  // To make the chat feel truly live, we run a polling loop. Every
  // POLL_MS we re-fetch the session's messages via the REST endpoint and
  // merge any new ones into local state. The poller is idempotent — if
  // realtime *does* deliver a message between polls, the dedup-by-id below
  // keeps state consistent.
  //
  // We poll regardless of tab visibility. Background tabs are throttled
  // by the browser anyway, and the realtime visibilitychange handler
  // still refetches when the tab comes back to the foreground, but the
  // extra background polling costs essentially nothing and means we
  // never have a "stuck" state where the interval was never installed
  // (e.g. if the page first mounted while hidden).
  const POLL_MS = 2000;

  useEffect(() => {
    if (!sessionId) return;

    let cancelled = false;

    const poll = async () => {
      if (cancelled) return;
      try {
        const r = await fetch(`/api/messages/${sessionId}`);
        if (!r.ok || cancelled) return;
        const data = (await r.json()) as { messages: Message[] };
        if (cancelled) return;
        const fresh = data.messages ?? [];

        // Sync the "thinking" indicator with the latest message — same
        // logic as the realtime `refetch()` above. Without this, an admin
        // reply that arrived only via polling would leave the indicator
        // spinning even though the chat visually shows the reply.
        const last = fresh.at(-1);
        if (last) {
          if (last.sender_type === "admin") setThinking(false);
          else if (last.sender_type === "user") setThinking(true);
        }

        // Seed the special-reply state so first-time / completion
        // greetings don't re-fire after a polling refresh. Mirrors the
        // realtime-side seeding in `refetch()` above.
        specialReplyStateRef.current.hasMessagedBefore =
          fresh.some((m) => m.sender_type === "user");
        const completionMatches = fresh.filter(
          (m) => m.sender_type === "user" &&
            (m.text.toLowerCase().includes("work is successfully completed") ||
              m.text.toLowerCase().includes("first work is successfully completed")),
        ).length;
        specialReplyStateRef.current.workCompletions = completionMatches;

        setMessages((prev) => {
          // Merge by id: keep any locally-appended optimistic messages that
          // haven't yet echoed through the server, add any new ones from the
          // server response, and preserve original ordering by re-sorting on
          // created_at. If nothing actually changed, return `prev` unchanged
          // so React doesn't trigger an unnecessary re-render.
          const known = new Set(prev.map((m) => m.id));
          const additions = fresh.filter((m) => !known.has(m.id));
          if (additions.length === 0) return prev;
          const merged = [...prev, ...additions].sort((a, b) =>
            a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : 0
          );
          return merged;
        });
      } catch {
        // Network blip — try again on the next tick. Don't surface an error
        // here: the user just sees a slightly stale view, which is the same
        // as if realtime were down.
      }
    };

    // Fire one immediate sync so the user doesn't have to wait POLL_MS for
    // the first refresh after mounting. Then start the interval.
    void poll();
    const id = window.setInterval(poll, POLL_MS);

    // When the tab comes back to the foreground, run an immediate poll.
    // setInterval is throttled in background tabs but keeps running, so
    // the user always gets up-to-date state the moment they look at the
    // chat again — without waiting for the next interval tick.
    const onVisible = () => {
      if (document.visibilityState === "visible") void poll();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelled = true;
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [sessionId]);

  let latestUserMessageId: string | null = null;
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i].sender_type === "user") {
      latestUserMessageId = messages[i].id;
      break;
    }
  }

  useEffect(() => {
    if (!thinking) {
      setThinkingCycle({ segments: [], totalShown: 0 });
      return;
    }
    if (!latestUserMessageId) return;

    setThinkingCycle((prev) => {
      if (prev.segments.some((s) => s.userMessageId === latestUserMessageId)) {
        return prev;
      }
      if (prev.segments.length === 0) {
        return {
          segments: [{ userMessageId: latestUserMessageId, startIndex: 0 }],
          totalShown: 1,
        };
      }
      const nextStart = prev.totalShown;
      const nextTotal = nextStart < STATUS_MESSAGES.length ? nextStart + 1 : nextStart;
      return {
        segments: [...prev.segments, { userMessageId: latestUserMessageId, startIndex: nextStart }],
        totalShown: nextTotal,
      };
    });
  }, [thinking, latestUserMessageId]);

  useEffect(() => {
    if (!thinking || !latestUserMessageId) return;
    const id = window.setInterval(() => {
      setThinkingCycle((prev) => {
        if (prev.segments.length === 0 || prev.totalShown >= STATUS_MESSAGES.length) {
          return prev;
        }
        return {
          ...prev,
          totalShown: prev.totalShown + 1,
        };
      });
    }, STATUS_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [thinking, latestUserMessageId]);


  const segmentByUserMsgId = new Map<string, { startIndex: number; count: number }>();
  for (let i = 0; i < thinkingCycle.segments.length; i++) {
    const seg = thinkingCycle.segments[i];
    const endIndex =
      i + 1 < thinkingCycle.segments.length
        ? thinkingCycle.segments[i + 1].startIndex
        : thinkingCycle.totalShown;
    const count = Math.max(0, endIndex - seg.startIndex);
    if (count > 0) {
      segmentByUserMsgId.set(seg.userMessageId, { startIndex: seg.startIndex, count });
    }
  }

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages.length, thinkingCycle.totalShown]);

  const send = useCallback(async () => {
    const text = draft.trim();
    if (!text || !sessionId || sending) return;
    setSending(true);
    setDraft("");
    try {
      const r = await fetch("/api/messages", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!r.ok) {
        setDraft(text);
        return;
      }
      const { message: saved } = (await r.json()) as { ok: boolean; message?: Message };
      setMessages((prev) => {
        const base = saved && !prev.some((x) => x.id === saved.id) ? [...prev, saved] : prev;
        return appendLocalAutoReplies(base, text);
      });
      setThinking(true);
    } finally {
      setSending(false);
    }
  }, [draft, sessionId, sending, appendLocalAutoReplies]);

  return (
    <div className={`${styles.shell} ${portalOpen ? styles.portalOpen : ""}`}>
      <div className={styles.top}>
        <div className={styles.topActions}>
          {/* Original portal icon hidden (functionality preserved) */}
          <button
            type="button"
            className={styles.portalTrigger}
            style={{ display: "none" }}
            hidden
            aria-hidden="true"
            tabIndex={-1}
            onClick={() => setPortalOpen(true)}
            aria-label="Open portal menu"
            title="Portal"
          >
            <i className="fa-solid fa-chalkboard-user matrix-icon"></i>
          </button>

          <button
            type="button"
            className={styles.portalTrigger}
            onClick={() => {
              window.location.href = "https://companyinfinity.com/";
            }}
            aria-label="Company Infinity"
            title="Company Infinity"
          >
            <i className="fa-solid fa-chalkboard-user matrix-icon"></i>
          </button>

          <Link href="/trending" className={styles.popularSearches} aria-label="Open popular searches">
            <h2>Universal Services Platform</h2>
            <svg className={styles.searchIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.35-4.35" />
            </svg>
          </Link>

          <button
  type="button"
  className={`${styles.topIcon} ${styles.topIconLink}`}
  onClick={() => router.push("/universe")}
  aria-label="Open Universe"
  title="Universe"
>
  ✨
</button>
        </div>

        <div className={styles.welcomeSection}>
          <div className={styles.welcomeRow}>
            <a href={`tel:${contact.phone}`} className={`${styles.welcomeIcon} ${styles.welcomeIconLink}`} aria-label="Call us" title={`Call ${contact.phone}`}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
              </svg>
            </a>
            <div className={styles.welcomeContent}>
              <h2 className={styles.welcomeTitle}>What can I do for you?</h2>
              <p className={styles.welcomeText}>Just a Call away or Convey me here</p>
            </div>
            <a href={`https://wa.me/${contact.whatsapp}`} target="_blank" rel="noopener noreferrer" className={`${styles.welcomeIcon} ${styles.welcomeIconLink} ${styles.whatsappIcon}`} aria-label="Chat on WhatsApp" title="WhatsApp">
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M20.52 3.48A11.87 11.87 0 0 0 12.06 0C5.5 0 .16 5.34.16 11.9c0 2.1.55 4.15 1.6 5.96L.06 24l6.29-1.65a11.9 11.9 0 0 0 5.7 1.45h.01c6.56 0 11.9-5.34 11.9-11.9 0-3.18-1.24-6.17-3.44-8.42ZM12.06 21.82h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.73.98 1-3.64-.23-.37a9.87 9.87 0 1 1 8.36 4.62Zm5.42-7.4c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.25-.46-2.38-1.46-.88-.78-1.47-1.75-1.64-2.05-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.21 5.08 4.5.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.08 1.76-.72 2.01-1.42.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35Z"/>
    </svg>
            </a>
          </div>
        </div>
      </div>

      <div ref={listRef} className={styles.list}>
        <div className={styles.messages}>
          {(() => {
            let currentTurnUserId: string | null = null;
            return messages.map((m, idx) => {
              const isUser = m.sender_type === "user";
              const isAuto = m.sender_type === "auto";
              if (isUser) {
                currentTurnUserId = m.id;
              } else if (m.sender_type === "admin") {
                currentTurnUserId = null;
              }
              const nextMsg = messages[idx + 1];
              const isEndOfTurn = !nextMsg || nextMsg.sender_type === "user";
              const seg =
                thinking && isEndOfTurn && currentTurnUserId
                  ? segmentByUserMsgId.get(currentTurnUserId)
                  : undefined;

              const showInfoCard =
                !infoDismissed &&
                !isUser &&
                /super\s*hero\s+is\s+ready/i.test(m.text);

              return (
                <div key={m.id} style={{ display: "contents" }}>
                  <div className={`${styles.msgRow} ${isUser ? styles.msgUser : styles.msgAdmin} ${isAuto ? styles.msgAuto : ""}`}>
                    <div className={styles.bubble} data-message-bubble="1">
                      <div className={styles.bubbleText}>{m.text}</div>
                      <div className={styles.bubbleTime}>{formatTime(m.created_at)}</div>
                    </div>
                  </div>
                  {showInfoCard && (
                    <div className={styles.infoCardWrap}>
                      <div className={styles.infoCard} role="note" aria-label="Info">
                        <button
                          type="button"
                          className={styles.infoCardClose}
                          onClick={() => setInfoDismissed(true)}
                          aria-label="Dismiss info card"
                        >
                          ×
                        </button>
                        <div className={styles.infoCardRow}>
                          <svg
                            className={styles.infoCardIcon}
                            viewBox="0 0 24 24"
                            aria-hidden="true"
                          >
                            <path
                              d="M12 2.5 2.1 20.5h19.8L12 2.5Z"
                              fill="#f59e0b"
                              stroke="#d97706"
                              strokeWidth="1"
                              strokeLinejoin="round"
                            />
                            <rect x="11" y="9" width="2" height="6" rx="1" fill="#1f2937" />
                            <circle cx="12" cy="17.5" r="1.15" fill="#1f2937" />
                          </svg>
                          <div className={styles.infoCardBody}>
                            <div className={styles.infoCardTitle}>Info:</div>
                            <p className={styles.infoCardText}>
                              Currently, <strong>&ldquo;HAI&rdquo;</strong> is ongoing with the paid version.
                              <br />
                              To Adopt the free version,
                              <br />
                              Increase your scorecard high with platform usage.
                            </p>
                            <a
                              href="https://companyinfinity.com"
                              target="_blank"
                              rel="noopener noreferrer"
                              className={styles.infoCardBtn}
                            >
                              USE HUMAN&rsquo;S SOCIAL MEDIA PLATFORM
                            </a>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                  {seg && (
                    <>
                      <ThinkingIndicator
                        startIndex={seg.startIndex}
                        count={seg.count}
                      />
                      {!infoDismissed && seg.startIndex + seg.count >= STATUS_MESSAGES.length && (
                        <div className={styles.infoCardWrap}>
                          <div className={styles.infoCard} role="note" aria-label="Info">
                            <button
                              type="button"
                              className={styles.infoCardClose}
                              onClick={() => setInfoDismissed(true)}
                              aria-label="Dismiss info card"
                            >
                              ×
                            </button>
                            <div className={styles.infoCardRow}>
                              <svg
                                className={styles.infoCardIcon}
                                viewBox="0 0 24 24"
                                aria-hidden="true"
                              >
                                <path
                                  d="M12 2.5 2.1 20.5h19.8L12 2.5Z"
                                  fill="#f59e0b"
                                  stroke="#d97706"
                                  strokeWidth="1"
                                  strokeLinejoin="round"
                                />
                                <rect x="11" y="9" width="2" height="6" rx="1" fill="#1f2937" />
                                <circle cx="12" cy="17.5" r="1.15" fill="#1f2937" />
                              </svg>
                              <div className={styles.infoCardBody}>
                                <div className={styles.infoCardTitle}>Info:</div>
                                <p className={styles.infoCardText}>
                                  Currently, <strong>&ldquo;HAI&rdquo;</strong> is ongoing with the paid version.
                                  <br />
                                  To Adopt the free version,
                                  <br />
                                  Increase your scorecard high with platform usage.
                                </p>
                                <a
                                  href="https://companyinfinity.com"
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className={styles.infoCardBtn}
                                >
                                  USE HUMAN&rsquo;S SOCIAL MEDIA PLATFORM
                                </a>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              );
            });
          })()}
        </div>
      </div>
  {!portalOpen && (
  <div ref={barRef} className={styles.bar}>
    <textarea
      className={styles.input}
      placeholder="Message here... Describe the work"
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter" && !e.shiftKey) {
          e.preventDefault();
          void send();
        }
      }}
      rows={1}
      style={{ resize: "none", minHeight: "44px", maxHeight: "150px" }}
    />

    <a
      href={`tel:${contact.phone}`}
      className={`${styles.iconBtn} ${styles.callBtn}`}
      aria-label="Call us"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
      </svg>
    </a>

    <button
      type="button"
      className={`${styles.iconBtn} ${styles.sendBtn}`}
      onClick={() => void send()}
      disabled={!draft.trim() || sending || !sessionId}
      aria-label="Send"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <line x1="22" y1="2" x2="11" y2="13" />
        <polygon points="22 2 15 22 11 13 2 9 22 2" />
      </svg>
    </button>
  </div>
)}

<PortalMenu open={portalOpen} onClose={() => setPortalOpen(false)} />
    </div>
  );
}
