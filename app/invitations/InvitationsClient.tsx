"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ShareSheet, type SharePayload } from "../../components/ShareSheet";
import { getEcosystemSharePath, getEcosystemShareUrl } from "../../lib/share-urls";
import styles from "../ecosystem/format-pages.module.css";

interface InvitationCard {
  id: string;
  to_recipient: string;
  subject: string;
  body: string;
}

const EMPTY_DRAFT = {
  to_recipient: "",
  subject: "",
  body: "",
};

export default function InvitationsClient({ initialId }: { initialId?: string } = {}) {
  const [entries, setEntries] = useState<InvitationCard[]>([]);
  const [index, setIndex] = useState(0);
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [status, setStatus] = useState("");
  const toastRef = useRef<number | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [sharePayload, setSharePayload] = useState<SharePayload | null>(null);
  const longPressRef = useRef<number | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const showToast = (msg: string) => {
    setStatus(msg);
    if (toastRef.current !== null) window.clearTimeout(toastRef.current);
    toastRef.current = window.setTimeout(() => setStatus(""), 2200);
  };

  useEffect(() => {
    let cancelled = false;
    fetch("/api/ecosystem?type=invitations", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { entries?: InvitationCard[] } | null) => {
        if (cancelled || !data) return;
        const list = Array.isArray(data.entries) ? data.entries : [];
        setEntries(list);
        if (list.length > 0) {
          const foundIdx = initialId ? list.findIndex((item) => item.id === initialId) : -1;
          const startIdx = foundIdx >= 0 ? foundIdx : 0;
          const first = list[startIdx];
          setIndex(startIdx);
          setDraft({
            to_recipient: first.to_recipient || "",
            subject: first.subject || "",
            body: first.body || "",
          });
          if (first.id) {
            window.history.replaceState(null, "", getEcosystemSharePath("invitation", first.id));
          }
        }
      })
      .catch(() => {
        /* keep clean black state */
      })
      .finally(() => {
        if (!cancelled) setLoaded(true);
      });
  return () => {
      cancelled = true;
      if (toastRef.current !== null) window.clearTimeout(toastRef.current);
      if (longPressRef.current !== null) window.clearTimeout(longPressRef.current);
    };
  }, [initialId]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [draft.body]);

  const totalItems = entries.length;
  const activeDot = totalItems > 0 ? index % 3 : 0;

  const goTo = (nextIdx: number) => {
    if (totalItems === 0) {
      setIndex(0);
      setDraft(EMPTY_DRAFT);
      return;
    }
    const safeIdx = ((nextIdx % totalItems) + totalItems) % totalItems;
    setIndex(safeIdx);
    const existing = entries[safeIdx];
    if (existing) {
      setDraft({
        to_recipient: existing.to_recipient || "",
        subject: existing.subject || "",
        body: existing.body || "",
      });
      if (existing.id) {
        window.history.replaceState(null, "", getEcosystemSharePath("invitation", existing.id));
      }
    } else {
      setDraft(EMPTY_DRAFT);
    }
  };

  const handleSave = async () => {
    if (!(draft.body ?? "").trim() && !(draft.subject ?? "").trim()) {
      showToast("Enter invitation details first");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/ecosystem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "invitations",
          ...draft,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; entry?: InvitationCard; error?: string };
      if (!res.ok || !json.ok || !json.entry) {
        showToast(json.error || "Could not save invitation");
        return;
      }
      setEntries((prev) => [json.entry!, ...prev]);
      setIndex(0);
      showToast("Saved to database");
    } catch {
      showToast("Save failed");
    } finally {
      setSaving(false);
    }
  };

  const openShare = () => {
    const active = entries[index];
    if (!active?.id) return;
    setSharePayload({
      title: active.subject || "AI Invitation",
      text: active.body || active.to_recipient,
      url: getEcosystemShareUrl("invitation", active.id),
    });
  };

  const clearLongPress = () => {
    if (longPressRef.current !== null) {
      window.clearTimeout(longPressRef.current);
      longPressRef.current = null;
    }
    touchStartRef.current = null;
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    const touch = e.touches[0];
    if (!touch) return;
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
    clearLongPress();
    longPressRef.current = window.setTimeout(() => {
      openShare();
      longPressRef.current = null;
    }, 500);
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLElement>) => {
    const start = touchStartRef.current;
    const touch = e.touches[0];
    if (!start || !touch) return;
    if (Math.abs(touch.clientX - start.x) > 10 || Math.abs(touch.clientY - start.y) > 10) {
      clearLongPress();
    }
  };


  return (
    <main className={styles.page}>
      <div className={styles.shell}>
        {!loaded || totalItems === 0 ? (
          <div style={{ flex: 1, background: "#000000" }} />
        ) : (
        <div className={`${styles.frameArea} ${styles.themeYellow}`}>
          <header className={styles.headerCard}>
            <Link href="/ecosystem?view=hub" className={styles.closeX} aria-label="Close page" title="Close">
              X
            </Link>

            <div className={styles.inviteHeaderStack}>
              <div className={styles.inviteFieldRow}>
                <span className={styles.inviteLabel}>To</span>
                <div className={styles.inviteInput}>{draft.to_recipient}</div>
              </div>
              <div className={styles.inviteFieldRow}>
                <span className={styles.inviteLabel}>Subject</span>
                <div className={styles.inviteInput}>{draft.subject}</div>
              </div>
            </div>
          </header>

          <section className={styles.bodyCard} aria-label="Invitation card" onDoubleClick={openShare} onTouchStart={handleTouchStart} onTouchMove={handleTouchMove} onTouchEnd={clearLongPress} onTouchCancel={clearLongPress}>
            <h1 className={styles.inviteHeading}>INVITATION CARD</h1>
            <div className={styles.cardScroll}>
            <div className={styles.bodyViewText}>{draft.body}</div>

            </div>

            <div className={styles.pagerRow}>
              <button
                type="button"
                className={styles.pagerArrow}
                onClick={() => goTo(index - 1)}
                disabled={totalItems <= 1}
                aria-label="Previous invitation"
              >
                <i className="fa-solid fa-arrow-left" aria-hidden="true" />
              </button>

              <div className={styles.dotsPill}>
                {[0, 1, 2].map((dot) => (
                  <button
                    key={dot}
                    type="button"
                    className={`${styles.dotBtn} ${activeDot === dot ? styles.dotActive : ""}`}
                    onClick={() => {
                      if (totalItems === 0) return;
                      const groupStart = Math.floor(index / 3) * 3;
                      const target = groupStart + dot;
                      goTo(target < totalItems ? target : 0);
                    }}
                    aria-label={`Invitation page ${dot + 1}`}
                  />
                ))}
              </div>

              <button
                type="button"
                className={styles.pagerArrow}
                onClick={() => goTo(index + 1)}
                disabled={totalItems <= 1}
                aria-label="Next invitation"
              >
                <i className="fa-solid fa-arrow-right" aria-hidden="true" />
              </button>
            </div>
          </section>
        </div>
        )}

        <nav className={styles.bottomNav} aria-label="Ecosystem navigation">
          <Link href="/message" className={styles.navItem}>
            <i className="fa-brands fa-whatsapp" aria-hidden="true" />
            <span>CHAT</span>
          </Link>

          <Link href="/universe" className={styles.navItem}>
            <i className="fa-brands fa-chrome" aria-hidden="true" />
            <span>SOCIAL MEDIA</span>
          </Link>

          <Link href="/ecosystem" className={`${styles.navItem} ${styles.navItemActive}`}>
            <i className="fa-solid fa-house" aria-hidden="true" />
            <span>HOME</span>
          </Link>
        </nav>
      </div>

      <ShareSheet payload={sharePayload} onClose={() => setSharePayload(null)} />
      {status ? <div className={styles.statusToast}>{status}</div> : null}
    </main>
  );
}
