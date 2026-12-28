"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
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

export default function InvitationsClient() {
  const [entries, setEntries] = useState<InvitationCard[]>([]);
  const [index, setIndex] = useState(0);
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [status, setStatus] = useState("");
  const toastRef = useRef<number | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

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
          const first = list[0];
          setIndex(0);
          setDraft({
            to_recipient: first.to_recipient || "",
            subject: first.subject || "",
            body: first.body || "",
          });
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
    };
  }, []);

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
    } else {
      setDraft(EMPTY_DRAFT);
    }
  };

  const handleSave = async () => {
    if (!draft.body.trim() && !draft.subject.trim()) {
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
              <label className={styles.inviteFieldRow}>
                <span className={styles.inviteLabel}>To</span>
                <input
                  type="text"
                  className={styles.inviteInput}
                  value={draft.to_recipient}
                  onChange={(e) => setDraft((prev) => ({ ...prev, to_recipient: e.target.value }))}
                  aria-label="To"
                />
              </label>
              <label className={styles.inviteFieldRow}>
                <span className={styles.inviteLabel}>Subject</span>
                <input
                  type="text"
                  className={styles.inviteInput}
                  value={draft.subject}
                  onChange={(e) => setDraft((prev) => ({ ...prev, subject: e.target.value }))}
                  aria-label="Subject"
                />
              </label>
            </div>
          </header>

          <section className={styles.bodyCard} aria-label="Invitation card">
            <h1 className={styles.inviteHeading}>INVITATION CARD</h1>
            <div className={styles.cardScroll}>
            <textarea
              ref={textareaRef}
              className={styles.bodyTextarea}
              placeholder="Write Here..."
              value={draft.body}
              onChange={(e) => setDraft((prev) => ({ ...prev, body: e.target.value }))}
              aria-label="Invitation body"
            />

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

      {status ? <div className={styles.statusToast}>{status}</div> : null}
    </main>
  );
}
