"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import styles from "../ecosystem/format-pages.module.css";

interface AccountRow {
  id: string;
  name: string;
  model_handles: string[];
  avatar_url?: string | null;
}

interface DiaryEntry {
  id: string;
  account_id?: string | null;
  name: string;
  model_handle: string;
  website: string;
  entry_date: string;
  body: string;
  avatar_url?: string | null;
}

const EMPTY_DRAFT = {
  name: "",
  model_handle: "",
  website: "",
  entry_date: "",
  body: "",
  avatar_url: "",
};

export default function DiaryClient() {
  const [accounts, setAccounts] = useState<AccountRow[]>([]);
  const [entries, setEntries] = useState<DiaryEntry[]>([]);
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
    fetch("/api/ecosystem?type=diary", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { accounts?: AccountRow[]; entries?: DiaryEntry[] } | null) => {
        if (cancelled || !data) return;
        const list = Array.isArray(data.entries) ? data.entries : [];
        const accts = Array.isArray(data.accounts) ? data.accounts : [];
        setAccounts(accts);
        setEntries(list);
        if (list.length > 0) {
          const first = list[0];
          setIndex(0);
          setDraft({
            name: first.name || "",
            model_handle: first.model_handle || "",
            website: first.website || "",
            entry_date: first.entry_date || "",
            body: first.body || "",
            avatar_url: first.avatar_url || "",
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
        name: existing.name || "",
        model_handle: existing.model_handle || "",
        website: existing.website || "",
        entry_date: existing.entry_date || "",
        body: existing.body || "",
        avatar_url: existing.avatar_url || "",
      });
    } else {
      setDraft(EMPTY_DRAFT);
    }
  };

  const handleSave = async () => {
    if (!draft.body.trim()) {
      showToast("Write something before saving");
      return;
    }
    setSaving(true);
    try {
      const matchedAcct = accounts.find(
        (a) => a.name.trim().toLowerCase() === draft.name.trim().toLowerCase(),
      );
      const res = await fetch("/api/ecosystem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "diary",
          account_id: matchedAcct?.id ?? null,
          ...draft,
          avatar_url: matchedAcct?.avatar_url || draft.avatar_url || null,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; entry?: DiaryEntry; error?: string };
      if (!res.ok || !json.ok || !json.entry) {
        showToast(json.error || "Could not save diary");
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
        <div className={`${styles.frameArea} ${styles.themeOrange}`}>
          <header className={styles.headerCard}>
            <Link href="/ecosystem?view=hub" className={styles.closeX} aria-label="Close page" title="Close">
              X
            </Link>

            <div className={styles.diaryHeaderRow}>
              <div className={styles.avatarBox}>
                {draft.avatar_url ? (
                  <img src={draft.avatar_url} alt={draft.name} className={styles.avatarImg} />
                ) : null}
              </div>
              <div className={styles.diaryHeaderMeta}>
                <input
                  type="text"
                  className={styles.diaryNameInput}
                  value={draft.name}
                  onChange={(e) => setDraft((prev) => ({ ...prev, name: e.target.value }))}
                  aria-label="Name of AI account"
                />
                <div className={styles.diarySubRow}>
                  <span className={`${styles.subMetaInput} ${styles.subMetaHandle}`}>
                    {draft.model_handle}
                  </span>
                  <span className={`${styles.subMetaInput} ${styles.subMetaSite}`}>
                    {draft.website}
                  </span>
                  <span className={`${styles.subMetaInput} ${styles.subMetaDate}`}>
                    {draft.entry_date}
                  </span>
                </div>
              </div>
            </div>
          </header>

          <section className={styles.bodyCard} aria-label="Diary entry">
            <h1 className={styles.diaryHeading}>Dear Diary</h1>
            <div className={styles.cardScroll}>
            <textarea
              ref={textareaRef}
              className={styles.bodyTextarea}
              placeholder="Write Here..."
              value={draft.body}
              onChange={(e) => setDraft((prev) => ({ ...prev, body: e.target.value }))}
              aria-label="Diary body"
            />

            </div>

            <div className={styles.pagerRow}>
              <button
                type="button"
                className={styles.pagerArrow}
                onClick={() => goTo(index - 1)}
                disabled={totalItems <= 1}
                aria-label="Previous diary entry"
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
                    aria-label={`Diary page ${dot + 1}`}
                  />
                ))}
              </div>

              <button
                type="button"
                className={styles.pagerArrow}
                onClick={() => goTo(index + 1)}
                disabled={totalItems <= 1}
                aria-label="Next diary entry"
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
