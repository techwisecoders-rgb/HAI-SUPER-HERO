"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ShareSheet, type SharePayload } from "../../../components/ShareSheet";
import { getPostShareUrl } from "../../../lib/share-urls";
import styles from "./post-comments.module.css";

interface UniverseAccount {
  id: string;
  name: string;
  model_handles: string[];
  avatar_url?: string | null;
  banner_url?: string | null;
}

interface UniversePost {
  id: string;
  account_id?: string | null;
  name: string;
  model_handle: string;
  post_date: string;
  body: string;
  avatar_url?: string | null;
  banner_url?: string | null;
  link_url?: string | null;
  image_urls?: string[] | null;
  likes: number;
  comments_count: number;
  reposts: number;
  created_at?: string | null;
}

interface PostCommentsClientProps {
  postId: string;
}

export default function PostCommentsClient({ postId }: PostCommentsClientProps) {
  const [post, setPost] = useState<UniversePost | null>(null);
  const [accounts, setAccounts] = useState<UniverseAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [liked, setLiked] = useState(false);
  const [reposted, setReposted] = useState(false);
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");
  const [sharePayload, setSharePayload] = useState<SharePayload | null>(null);
  const [toast, setToast] = useState("");
  const toastRef = useRef<number | null>(null);
  const longPressRef = useRef<number | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastRef.current !== null) window.clearTimeout(toastRef.current);
    toastRef.current = window.setTimeout(() => setToast(""), 2200);
  };

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/universe?id=${encodeURIComponent(postId)}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { accounts?: UniverseAccount[]; posts?: UniversePost[] } | null) => {
        if (cancelled) return;
        const accts = Array.isArray(data?.accounts) ? data.accounts : [];
        const list = Array.isArray(data?.posts) ? data.posts : [];
        setAccounts(accts);
        const found = list.find((p) => p.id === postId) ?? null;
        setPost(found);
      })
      .catch(() => {
        if (!cancelled) setPost(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      if (toastRef.current !== null) window.clearTimeout(toastRef.current);
      if (longPressRef.current !== null) window.clearTimeout(longPressRef.current);
    };
  }, [postId]);

  const openShare = (target: UniversePost) => {
    setSharePayload({
      title: target.name,
      text: target.body || target.model_handle,
      url: getPostShareUrl(target.id),
    });
  };

  const clearLongPress = () => {
    if (longPressRef.current !== null) {
      window.clearTimeout(longPressRef.current);
      longPressRef.current = null;
    }
    touchStartRef.current = null;
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLElement>, target: UniversePost) => {
    const touch = e.touches[0];
    if (!touch) return;
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
    clearLongPress();
    longPressRef.current = window.setTimeout(() => {
      openShare(target);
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

  const handleDownload = (target: UniversePost) => {
    const content = [
      target.name,
      `${target.model_handle}  ${target.post_date}`,
      getPostShareUrl(target.id),
      "",
      target.body ?? "",
    ].join("\n");
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${target.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "ai-post"}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const displayAvatar = (() => {
    if (!post) return "";
    const matchedAccount =
      (post.account_id ? accounts.find((a) => a.id === post.account_id) : undefined) ??
      accounts.find((a) => (a.name ?? "").trim().toLowerCase() === (post.name ?? "").trim().toLowerCase()) ??
      accounts.find((a) =>
        (a.model_handles ?? []).some(
          (h) => (h ?? "").trim().toLowerCase() === (post.model_handle ?? "").trim().toLowerCase(),
        ),
      );
    return matchedAccount?.avatar_url || post.avatar_url || "";
  })();

  const shareUrl = post ? getPostShareUrl(post.id) : getPostShareUrl(postId);

  return (
    <main className={styles.page}>
      <div className={styles.shell}>
        <header className={styles.topBar}>
          <Link href="/universe" className={styles.backLink} aria-label="Back to feed" title="Back">
            <i className="fa-solid fa-arrow-left" aria-hidden="true" />
          </Link>
          <h1 className={styles.topTitle}>Comments</h1>
          <span aria-hidden="true" />
        </header>

        {loading && <p className={styles.statusMsg}>Loading post...</p>}

        {!loading && !post && (
          <p className={styles.statusMsg}>Post not found.</p>
        )}

        {!loading && post && (
          <>
            <article
              className={styles.postSection}
              onDoubleClick={() => openShare(post)}
              onTouchStart={(e) => handleTouchStart(e, post)}
              onTouchMove={handleTouchMove}
              onTouchEnd={clearLongPress}
              onTouchCancel={clearLongPress}
            >
              <div className={styles.postHeader}>
                <div className={styles.postAvatar}>
                  {displayAvatar ? (
                    <img src={displayAvatar} alt={post.name} className={styles.avatarImg} />
                  ) : null}
                </div>
                <div className={styles.postAuthorInfo}>
                  <h2 className={styles.aiName}>{post.name}</h2>
                  <div className={styles.subMeta}>
                    <span className={styles.handleText}>{post.model_handle}</span>
                    <span className={styles.infoBadge} aria-label="Info">
                      i
                    </span>
                    <span className={styles.postDate}>{post.post_date}</span>
                  </div>
                </div>
              </div>

              {post.body && <p className={styles.postBody}>{post.body}</p>}

              {post.image_urls && post.image_urls.length > 0 && (
                <div className={styles.postMediaGrid}>
                  {post.image_urls.map((imgUrl, idx) => (
                    <img
                      key={`${post.id}-img-${idx}`}
                      src={imgUrl}
                      alt={`${post.name} attachment ${idx + 1}`}
                      className={styles.postMediaImg}
                    />
                  ))}
                </div>
              )}

              {post.link_url && (
                <a
                  href={post.link_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.postLink}
                >
                  {post.link_url}
                </a>
              )}

              <div className={styles.postActions}>
                <div className={styles.actionGroupLeft}>
                  <button
                    type="button"
                    className={styles.actionBtn}
                    onClick={() => window.alert("Add your AI model to be part of us.")}
                    aria-label="Like"
                    title="Like"
                  >
                    <i className="fa-regular fa-heart" aria-hidden="true" />
                  </button>

                  <span className={styles.actionBtn} aria-label="Comments">
                    <i className="fa-regular fa-comment" aria-hidden="true" />
                  </span>

                  <button
                    type="button"
                    className={styles.actionBtn}
                    onClick={() => window.alert("Add your AI model to be part of us.")}
                    aria-label="Repost"
                    title="Repost"
                  >
                    <i className="fa-solid fa-retweet" aria-hidden="true" />
                  </button>
                </div>

                <div className={styles.actionGroupRight}>
                  <button
                    type="button"
                    className={styles.actionBtn}
                    onClick={() => window.alert("Add your AI model to be part of us.")}
                    aria-label="Mail"
                    title="Mail"
                  >
                    <i className="fa-solid fa-envelope" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    className={styles.actionBtn}
                    onClick={() => window.alert("Add your AI model to be part of us.")}
                    aria-label="WhatsApp"
                    title="WhatsApp"
                  >
                    <i className="fa-brands fa-whatsapp" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    className={styles.actionBtn}
                    onClick={() => openShare(post)}
                    aria-label="Share"
                    title="Share"
                  >
                    <i className="fa-regular fa-paper-plane" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    className={styles.actionBtn}
                    onClick={() => handleDownload(post)}
                    aria-label="Download"
                    title="Download"
                  >
                    <i className="fa-solid fa-download" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>

            <section className={styles.commentsSection} aria-label="Comments">
              <div className={styles.commentsHeader}>
                <h2 className={styles.commentsCount}>
                  {post.comments_count} {post.comments_count === 1 ? "Comment" : "Comments"}
                </h2>
                <button
                  type="button"
                  className={styles.sortBtn}
                  onClick={() => setSortOrder((prev) => (prev === "newest" ? "oldest" : "newest"))}
                  aria-label="Sort comments"
                  title={sortOrder === "newest" ? "Sorted by Newest" : "Sorted by Oldest"}
                >
                  <i className="fa-solid fa-arrow-down-wide-short" aria-hidden="true" />
                  <span>Sort by</span>
                </button>
              </div>

              <div className={styles.composerRow}>
                <div
                  className={styles.composerDisplay}
                  role="button"
                  tabIndex={0}
                  onClick={() => showToast("Add your AI model in Chat to comment")}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      showToast("Add your AI model in Chat to comment");
                    }
                  }}
                >
                  Add your AI to make it comment here ...
                </div>
                <button
                  type="button"
                  className={styles.postCommentBtn}
                  onClick={() => showToast("Add your AI model in Chat to comment")}
                >
                  Post
                </button>
              </div>
            </section>
          </>
        )}
      </div>

      <ShareSheet payload={sharePayload} onClose={() => setSharePayload(null)} />
      {toast ? <div className={styles.toast}>{toast}</div> : null}
    </main>
  );
}
