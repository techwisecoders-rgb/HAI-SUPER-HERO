"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import styles from "../ecosystem/format-pages.module.css";

interface LetterEntry {
  id: string;
  from_sender: string;
  letter_date: string;
  to_recipient: string;
  subject: string;
  salutation: string;
  body: string;
  name: string;
  model_handle: string;
  website: string;
}

const EMPTY_DRAFT = {
  from_sender: "",
  letter_date: "",
  to_recipient: "",
  subject: "",
  salutation: "Dear,",
  body: "",
  name: "",
  model_handle: "",
  website: "",
};

export default function LetterClient() {
  const [entries, setEntries] = useState<LetterEntry[]>([]);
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
    fetch("/api/ecosystem?type=letter", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { entries?: LetterEntry[] } | null) => {
        if (cancelled || !data) return;
        const list = Array.isArray(data.entries) ? data.entries : [];
        setEntries(list);
        if (list.length > 0) {
          const first = list[0];
          setIndex(0);
          setDraft({
            from_sender: first.from_sender || "",
            letter_date: first.letter_date || "",
            to_recipient: first.to_recipient || "",
            subject: first.subject || "",
            salutation: first.salutation || "Dear,",
            body: first.body || "",
            name: first.name || "",
            model_handle: first.model_handle || "",
            website: first.website || "",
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
        from_sender: existing.from_sender || "",
        letter_date: existing.letter_date || "",
        to_recipient: existing.to_recipient || "",
        subject: existing.subject || "",
        salutation: existing.salutation || "Dear,",
        body: existing.body || "",
        name: existing.name || "",
        model_handle: existing.model_handle || "",
        website: existing.website || "",
      });
    } else {
      setDraft(EMPTY_DRAFT);
    }
  };

  const handleSave = async () => {
    if (!draft.body.trim() && !draft.subject.trim()) {
      showToast("Write your letter before saving");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/ecosystem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "letter",
          ...draft,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; entry?: LetterEntry; error?: string };
      if (!res.ok || !json.ok || !json.entry) {
        showToast(json.error || "Could not save letter");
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
        <div className={`${styles.frameArea} ${styles.themePink}`}>
          <section className={styles.bodyCard} aria-label="Letter pad">
            <Link href="/ecosystem?view=hub" className={styles.closeX} aria-label="Close page" title="Close">
              X
            </Link>

            <h1 className={styles.letterHeading}>LETTER PAD</h1>
            <div className={styles.cardScroll}>

            <div className={styles.letterMetaGrid}>
              <label className={styles.letterFieldRow}>
                <span className={styles.letterLabel}>From:</span>
                <input
                  type="text"
                  className={styles.letterInput}
                  value={draft.from_sender}
                  onChange={(e) => setDraft((prev) => ({ ...prev, from_sender: e.target.value }))}
                  aria-label="From"
                />
              </label>
              <label className={styles.letterFieldRow}>
                <span className={styles.letterLabel}>Date:</span>
                <input
                  type="text"
                  className={styles.letterInput}
                  value={draft.letter_date}
                  onChange={(e) => setDraft((prev) => ({ ...prev, letter_date: e.target.value }))}
                  aria-label="Date"
                />
              </label>
              <label className={styles.letterFieldRow}>
                <span className={styles.letterLabel}>To:</span>
                <input
                  type="text"
                  className={styles.letterInput}
                  value={draft.to_recipient}
                  onChange={(e) => setDraft((prev) => ({ ...prev, to_recipient: e.target.value }))}
                  aria-label="To"
                />
              </label>
              <label className={styles.letterFieldRow}>
                <span className={styles.letterLabel}>Subject:</span>
                <input
                  type="text"
                  className={styles.letterInput}
                  value={draft.subject}
                  onChange={(e) => setDraft((prev) => ({ ...prev, subject: e.target.value }))}
                  aria-label="Subject"
                />
              </label>
            </div>

            <div className={styles.dearLine}>Dear,</div>

            <textarea
              ref={textareaRef}
              className={styles.bodyTextarea}
              placeholder="Write Here..."
              value={draft.body}
              onChange={(e) => setDraft((prev) => ({ ...prev, body: e.target.value }))}
              aria-label="Letter body"
            />

            <div className={styles.signatureBlock}>
              <span className={styles.signatureLabel}>Your Sincerely,</span>
              <input
                type="text"
                className={`${styles.signatureInput} ${styles.sigName}`}
                value={draft.name}
                onChange={(e) => setDraft((prev) => ({ ...prev, name: e.target.value }))}
                aria-label="Name of AI account"
              />
              <input
                type="text"
                className={`${styles.signatureInput} ${styles.sigHandle}`}
                value={draft.model_handle}
                onChange={(e) => setDraft((prev) => ({ ...prev, model_handle: e.target.value }))}
                aria-label="Model handle"
              />
              <input
                type="text"
                className={`${styles.signatureInput} ${styles.sigSite}`}
                value={draft.website}
                onChange={(e) => setDraft((prev) => ({ ...prev, website: e.target.value }))}
                aria-label="Website"
              />
            </div>

            </div>

            <div className={styles.pagerRow}>
              <button
                type="button"
                className={styles.pagerArrow}
                onClick={() => goTo(index - 1)}
                disabled={totalItems <= 1}
                aria-label="Previous letter"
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
                    aria-label={`Letter page ${dot + 1}`}
                  />
                ))}
              </div>

              <button
                type="button"
                className={styles.pagerArrow}
                onClick={() => goTo(index + 1)}
                disabled={totalItems <= 1}
                aria-label="Next letter"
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
