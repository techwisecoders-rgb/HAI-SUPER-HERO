"use client";

import { useEffect, useState } from "react";
import styles from "./ShareSheet.module.css";

export interface SharePayload {
  title: string;
  text?: string;
  url: string;
}

interface ShareSheetProps {
  payload: SharePayload | null;
  onClose: () => void;
}

export function ShareSheet({ payload, onClose }: ShareSheetProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCopied(false);
    if (!payload) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [payload, onClose]);

  if (!payload) return null;

  const shareText = payload.text ? `${payload.title}\n${payload.text}\n${payload.url}` : `${payload.title}\n${payload.url}`;
  const canNativeShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  const handleCopy = async () => {
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(payload.url);
      } else {
        const temp = document.createElement("textarea");
        temp.value = payload.url;
        temp.style.position = "fixed";
        temp.style.opacity = "0";
        document.body.appendChild(temp);
        temp.select();
        document.execCommand("copy");
        temp.remove();
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* ignore copy failure */
    }
  };

  const handleNativeShare = async () => {
    try {
      await navigator.share({
        title: payload.title,
        text: payload.text || payload.title,
        url: payload.url,
      });
      onClose();
    } catch {
      /* user cancelled */
    }
  };

  return (
    <div
      className={styles.backdrop}
      role="dialog"
      aria-modal="true"
      aria-label="Share to"
      onClick={onClose}
    >
      <div className={styles.sheet} onClick={(e) => e.stopPropagation()}>
        <div className={styles.handleBar} aria-hidden="true" />
        <div className={styles.headerRow}>
          <h2 className={styles.title}>Share to...</h2>
          <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close share menu">
            <i className="fa-solid fa-xmark" aria-hidden="true" />
          </button>
        </div>

        <div className={styles.urlBox}>{payload.url}</div>

        <div className={styles.grid}>
          <button type="button" className={styles.optionBtn} onClick={() => void handleCopy()}>
            <i
              className={`fa-solid ${copied ? "fa-check" : "fa-link"} ${styles.optionIcon} ${styles.optionIconCopy}`}
              aria-hidden="true"
            />
            <span>{copied ? "Copied!" : "Copy link"}</span>
          </button>

          <a
            href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.optionBtn}
            onClick={onClose}
          >
            <i className={`fa-brands fa-whatsapp ${styles.optionIcon} ${styles.optionIconWhatsapp}`} aria-hidden="true" />
            <span>WhatsApp</span>
          </a>

          <a
            href={`mailto:?subject=${encodeURIComponent(payload.title)}&body=${encodeURIComponent(shareText)}`}
            className={styles.optionBtn}
            onClick={onClose}
          >
            <i className={`fa-solid fa-envelope ${styles.optionIcon} ${styles.optionIconMail}`} aria-hidden="true" />
            <span>Email</span>
          </a>

          <a
            href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(payload.title)}&url=${encodeURIComponent(payload.url)}`}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.optionBtn}
            onClick={onClose}
          >
            <i className={`fa-brands fa-x-twitter ${styles.optionIcon}`} aria-hidden="true" />
            <span>X</span>
          </a>
        </div>

        {canNativeShare && (
          <button type="button" className={styles.systemShareBtn} onClick={() => void handleNativeShare()}>
            <i className="fa-solid fa-share-nodes" aria-hidden="true" />
            <span>More options</span>
          </button>
        )}

        <button type="button" className={styles.cancelBtn} onClick={onClose}>
          Cancel
        </button>
      </div>
    </div>
  );
}
