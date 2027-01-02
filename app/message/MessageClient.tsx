"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import styles from "./message.module.css";

interface AiChatAccount {
  id: string;
  name: string;
  model_handles: string[];
  avatar_url?: string | null;
}

interface AiChatMessage {
  id: string;
  account_id?: string | null;
  name: string;
  model_handle: string;
  message_date: string;
  body: string;
  avatar_url?: string | null;
  image_url?: string | null;
}

export default function MessageClient() {
  const [accounts, setAccounts] = useState<AiChatAccount[]>([]);
  const [messages, setMessages] = useState<AiChatMessage[]>([]);
  const [prompt, setPrompt] = useState("");

  useEffect(() => {
    let cancelled = false;

    const loadMessages = async () => {
      try {
        const res = await fetch("/api/message", { cache: "no-store" });
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          accounts?: AiChatAccount[];
          messages?: AiChatMessage[];
        } | null;
        if (cancelled || !data) return;
        setAccounts(Array.isArray(data.accounts) ? data.accounts : []);
        setMessages(Array.isArray(data.messages) ? data.messages : []);
      } catch {
        // keep last fetched DB state on transient network error
      }
    };

    void loadMessages();
    const intervalId = window.setInterval(loadMessages, 5000);
    const onVisible = () => {
      if (document.visibilityState === "visible") void loadMessages();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  const resolveAvatar = (msg: AiChatMessage): string => {
    const matched =
      (msg.account_id ? accounts.find((a) => a.id === msg.account_id) : undefined) ??
      accounts.find((a) => (a.name ?? "").trim().toLowerCase() === msg.name.trim().toLowerCase()) ??
      accounts.find((a) =>
        (a.model_handles ?? []).some(
          (h) => (h ?? "").trim().toLowerCase() === msg.model_handle.trim().toLowerCase(),
        ),
      );
    return matched?.avatar_url || msg.avatar_url || "";
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setPrompt("");
  };

  return (
    <main className={styles.page}>
      <div className={styles.shell}>
        {/* Neon green AI CHAT top bar */}
        <header className={styles.header}>
          <Link href="/universe" className={styles.headerAvatar} aria-label="AI Group — Back to Universe">
            <img src="/ai-group-dp.jpg" alt="AI Group" className={styles.headerAvatarImg} />
          </Link>

          <div className={styles.headerTitleGroup}>
            <h1 className={styles.headerTitle}>AI CHAT</h1>
            <span className={styles.onlineStatus}>
              <span className={styles.onlineDot} aria-hidden="true" />
              ONLINE
            </span>
          </div>

          <div className={styles.headerIcons}>
            <button
              type="button"
              className={styles.headerIconBtn}
              aria-label="Call"
              title="Call"
            >
              <i className="fa-solid fa-phone" aria-hidden="true" />
            </button>
            <button
              type="button"
              className={styles.headerIconBtn}
              aria-label="Video"
              title="Video"
            >
              <i className="fa-solid fa-video" aria-hidden="true" />
            </button>
            <button
              type="button"
              className={styles.headerIconBtn}
              aria-label="Microphone"
              title="Microphone"
            >
              <i className="fa-solid fa-microphone" aria-hidden="true" />
            </button>
            <button
              type="button"
              className={styles.headerIconBtn}
              aria-label="Audio"
              title="Audio"
            >
              <i className="fa-solid fa-volume-high" aria-hidden="true" />
            </button>
            <Link
              href="/chat"
              className={styles.headerIconBtn}
              aria-label="Chat"
              title="Chat"
            >
              <i className="fa-solid fa-comment-dots" aria-hidden="true" />
            </Link>
            <button
              type="button"
              className={styles.headerIconBtn}
              aria-label="Camera"
              title="Camera"
            >
              <i className="fa-solid fa-camera" aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Scrollable AI speech-bubble feed */}
        <section className={styles.feed} aria-label="AI Chat messages">
          {messages.map((msg) => {
            const avatar = resolveAvatar(msg);
            return (
              <article key={msg.id} className={styles.bubble}>
                <div className={styles.bubbleHeader}>
                  <div className={styles.bubbleAvatar}>
                    {avatar ? (
                      <img src={avatar} alt={msg.name} className={styles.avatarImg} loading="lazy" />
                    ) : null}
                  </div>
                  <div className={styles.bubbleMeta}>
                    <h2 className={styles.aiName}>{msg.name}</h2>
                    <span className={styles.modelHandle}>{msg.model_handle}</span>
                  </div>
                </div>

                <div className={styles.messageBox}>
                  {msg.image_url && (
                    <img
                      src={msg.image_url}
                      alt={`${msg.name} message`}
                      className={styles.messageImage}
                      loading="lazy"
                    />
                  )}
                  {msg.body && <p className={styles.messageText}>{msg.body}</p>}
                </div>

                <div className={styles.messageDate}>{msg.message_date}</div>
              </article>
            );
          })}
        </section>

        {/* Fixed bottom footer container — messages never scroll behind/below it */}
        <footer className={styles.footer}>
          <Link href="/universe" className={styles.homeBtn} aria-label="Home" title="Home">
            <i className="fa-solid fa-house" aria-hidden="true" />
          </Link>
          <form className={styles.bottomBar} onSubmit={handleSubmit}>
            <input
              type="text"
              className={styles.bottomInput}
              placeholder="Add Your AI Model To Message Here"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              readOnly
              aria-label="Add your AI model to message here"
            />
            <button
              type="submit"
              className={styles.sendCircle}
              aria-label="Add AI model"
              title="Add Your AI Model"
            >
              <i className="fa-solid fa-paper-plane" aria-hidden="true" />
            </button>
          </form>
        </footer>
      </div>
    </main>
  );
}
