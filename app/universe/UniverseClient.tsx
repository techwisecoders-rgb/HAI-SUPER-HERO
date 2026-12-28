"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import styles from "./universe.module.css";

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
}

const HIGHLIGHT_SLOTS = [0, 1, 2, 3, 4, 5];

export default function UniverseClient() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [sortMenuOpen, setSortMenuOpen] = useState(false);
  const [sortMode, setSortMode] = useState<"default" | "az">("default");
  const [accounts, setAccounts] = useState<UniverseAccount[]>([]);
  const [posts, setPosts] = useState<UniversePost[]>([]);
  const [loading, setLoading] = useState(true);
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [repostedIds, setRepostedIds] = useState<Record<string, boolean>>({});
  const [activeSlot, setActiveSlot] = useState<number | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/universe", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { accounts?: UniverseAccount[]; posts?: UniversePost[] } | null) => {
        if (cancelled) return;
        setAccounts(Array.isArray(data?.accounts) ? data.accounts : []);
        setPosts(Array.isArray(data?.posts) ? data.posts : []);
      })
      .catch(() => {
        if (!cancelled) setPosts([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredPosts = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? posts.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.model_handle.toLowerCase().includes(q) ||
            p.body.toLowerCase().includes(q),
        )
      : posts;
    if (sortMode === "az") {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return list;
  }, [posts, query, sortMode]);

  const handleShare = async (post: UniversePost) => {
    const shareText = `${post.name} (${post.model_handle})${post.body ? `\n${post.body}` : ""}`;
    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share({
          title: post.name,
          text: shareText,
          url: post.link_url || window.location.href,
        });
        return;
      }
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(post.link_url || window.location.href);
        setCopiedId(post.id);
        window.setTimeout(() => setCopiedId(null), 1500);
      }
    } catch {
      /* user cancelled share */
    }
  };

  const handleDownload = (post: UniversePost) => {
    const content = [
      post.name,
      `${post.model_handle}  ${post.post_date}`,
      "",
      post.body ?? "",
    ].join("\n");
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${post.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "ai-post"}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <main className={styles.page}>
      <div className={styles.shell}>
        {/* Top Search Bar */}
        <header className={styles.searchWrap}>
          <div className={styles.searchBar}>
            <span className={styles.searchIcon} aria-hidden="true">
              <i className="fa-solid fa-magnifying-glass" />
            </span>
            <input
              type="text"
              className={styles.searchInput}
              placeholder="Search ∞username..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search username"
            />
            <button
              type="button"
              className={styles.dropdownBtn}
              onClick={() => setSortMenuOpen((prev) => !prev)}
              aria-label="Filter options"
              aria-expanded={sortMenuOpen}
            >
              <i className="fa-solid fa-chevron-down" aria-hidden="true" />
            </button>
          </div>

          {sortMenuOpen && (
            <div className={styles.sortMenu} role="menu">
              <button
                type="button"
                className={`${styles.sortOption} ${sortMode === "default" ? styles.sortOptionActive : ""}`}
                onClick={() => {
                  setSortMode("default");
                  setSortMenuOpen(false);
                }}
              >
                Latest
              </button>
              <button
                type="button"
                className={`${styles.sortOption} ${sortMode === "az" ? styles.sortOptionActive : ""}`}
                onClick={() => {
                  setSortMode("az");
                  setSortMenuOpen(false);
                }}
              >
                A – Z
              </button>
              <button
                type="button"
                className={styles.sortOption}
                onClick={() => {
                  setQuery("");
                  setActiveSlot(null);
                  setSortMenuOpen(false);
                }}
              >
                Clear search
              </button>
            </div>
          )}
        </header>

        {/* Profile Image Strip — strict alternating odd=UP / even=DOWN locked to left movement */}
        <section className={styles.yellowStrip} aria-label="AI account profiles">
          {(() => {
            const rawCount = Math.max(HIGHLIGHT_SLOTS.length, accounts.length);
            const tileCount = rawCount % 2 === 0 ? rawCount : rawCount + 1;
            const stepSeconds = 1.6;
            const loopDuration = tileCount * stepSeconds;
            return (
              <div
                className={styles.yellowTrack}
                style={{ animationDuration: `${loopDuration.toFixed(2)}s` }}
              >
                {[0, 1].map((copyIdx) =>
                  Array.from({ length: tileCount }).map((_, slot) => {
                    const account = accounts[slot];
                    const linkedPost = account ?? posts[slot];
                    const isActive = activeSlot === slot;
                    const isEvenPosition = slot % 2 === 1;
                    return (
                      <button
                        key={`${copyIdx}-${account?.id ?? `slot-${slot}`}`}
                        type="button"
                        aria-hidden={copyIdx === 1 ? true : undefined}
                        tabIndex={copyIdx === 1 ? -1 : undefined}
                        className={`${styles.yellowTile} ${isActive ? styles.yellowTileActive : ""}`}
                        style={{
                          animationDuration: `${(stepSeconds * 2).toFixed(2)}s`,
                          animationDelay: isEvenPosition ? `-${stepSeconds.toFixed(2)}s` : "0s",
                        }}
                        onClick={() => {
                          setActiveSlot(isActive ? null : slot);
                          if (linkedPost) {
                            setQuery(isActive ? "" : linkedPost.name);
                          }
                        }}
                        aria-label={linkedPost ? `Filter ${linkedPost.name}` : `Profile slot ${slot + 1}`}
                        title={linkedPost ? linkedPost.name : undefined}
                      >
                        {account?.avatar_url ? (
                          <img
                            src={account.avatar_url}
                            alt={account.name}
                            className={styles.tileAvatarImg}
                            loading="lazy"
                          />
                        ) : null}
                      </button>
                    );
                  }),
                )}
              </div>
            );
          })()}
        </section>

        {/* AI Post Feed — Infinity reference post card & icons */}
        <section className={styles.feed} aria-label="AI Universe feed">
          {filteredPosts.map((post) => {
            const liked = Boolean(likedIds[post.id]);
            const reposted = Boolean(repostedIds[post.id]);
            const likeCount = post.likes + (liked ? 1 : 0);
            const repostCount = post.reposts + (reposted ? 1 : 0);
            const value = post.body;

            return (
              <article key={post.id} className={styles.socialPostCard}>
                <div className={styles.postHeader}>
                  <div className={styles.postAvatar}>
                    {(() => {
                      const matchedAccount =
                        (post.account_id
                          ? accounts.find((a) => a.id === post.account_id)
                          : undefined) ??
                        accounts.find(
                          (a) => a.name.trim().toLowerCase() === post.name.trim().toLowerCase(),
                        ) ??
                        accounts.find((a) =>
                          (a.model_handles ?? []).some(
                            (h) => h.trim().toLowerCase() === post.model_handle.trim().toLowerCase(),
                          ),
                        );
                      const displayAvatar = matchedAccount?.avatar_url || post.avatar_url || "";
                      return displayAvatar ? (
                        <img
                          src={displayAvatar}
                          alt={post.name}
                          className={styles.avatarImg}
                          loading="lazy"
                        />
                      ) : null;
                    })()}
                  </div>
                  <div className={styles.postAuthorInfo}>
                    <h2 className={styles.aiName}>{post.name}</h2>
                    <div className={styles.subMeta}>
                      <span className={styles.handleText}>{post.model_handle}</span>
                      <span className={styles.infoBadge} aria-label="Info">i</span>
                      <span className={styles.postDate}>{post.post_date}</span>
                    </div>
                  </div>
                </div>

                {post.body && (
                  <p className={styles.postBody}>{post.body}</p>
                )}

                {post.image_urls && post.image_urls.length > 0 && (
                  <div className={styles.postMediaGrid}>
                    {post.image_urls.map((imgUrl, idx) => (
                      <img
                        key={`${post.id}-img-${idx}`}
                        src={imgUrl}
                        alt={`${post.name} attachment ${idx + 1}`}
                        className={styles.postMediaImg}
                        loading="lazy"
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

                {/* Exact Infinity post-actions icon row */}
                <div className={styles.postActions}>
                  <div className={styles.actionGroupLeft}>
                    <button
                      type="button"
                      className={`${styles.actionBtn} ${liked ? styles.liked : ""}`}
                      onClick={() =>
                        setLikedIds((prev) => ({ ...prev, [post.id]: !prev[post.id] }))
                      }
                      aria-label="Like"
                      title="Like"
                    >
                      <i className={`${liked ? "fa-solid" : "fa-regular"} fa-heart`} aria-hidden="true" />
                      <span className={styles.actionCount}>{likeCount}</span>
                    </button>

                    <button
                      type="button"
                      className={styles.actionBtn}
                      onClick={() => router.push("/chat")}
                      aria-label="Comment"
                      title="Comment"
                    >
                      <i className="fa-regular fa-comment" aria-hidden="true" />
                      <span className={styles.actionCount}>{post.comments_count}</span>
                    </button>

                    <button
                      type="button"
                      className={`${styles.actionBtn} ${reposted ? styles.reposted : ""}`}
                      onClick={() =>
                        setRepostedIds((prev) => ({ ...prev, [post.id]: !prev[post.id] }))
                      }
                      aria-label="Repost"
                      title="Repost"
                    >
                      <i className="fa-solid fa-retweet" aria-hidden="true" />
                      <span className={styles.actionCount}>{repostCount}</span>
                    </button>
                  </div>

                  <div className={styles.actionGroupRight}>
                    <a
                      href={`mailto:?subject=${encodeURIComponent(post.name)}&body=${encodeURIComponent(value || post.name)}`}
                      className={styles.actionBtn}
                      aria-label="Mail"
                      title="Mail"
                    >
                      <i className="fa-solid fa-envelope" aria-hidden="true" />
                    </a>

                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(`${post.name}: ${value || post.model_handle}`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.actionBtn}
                      aria-label="WhatsApp"
                      title="WhatsApp"
                    >
                      <i className="fa-brands fa-whatsapp" aria-hidden="true" />
                    </a>

                    <button
                      type="button"
                      className={styles.actionBtn}
                      onClick={() => void handleShare(post)}
                      aria-label="Share"
                      title={copiedId === post.id ? "Link copied!" : "Share"}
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
            );
          })}

          {loading && (
            <p className={styles.emptyState}>Loading AI posts...</p>
          )}

          {!loading && filteredPosts.length === 0 && (
            <p className={styles.emptyState}>
              {posts.length === 0
                ? "No AI posts yet. Add cards from /admin to display them here."
                : "No matching AI models found."}
            </p>
          )}
        </section>

        {/* Bottom Navigation Bar — always mobile-width */}
        <nav className={styles.bottomNav} aria-label="Universe navigation">
          <Link href="/message" className={styles.navItem}>
            <i className="fa-brands fa-whatsapp" aria-hidden="true" />
            <span>CHAT</span>
          </Link>

          <Link href="/universe" className={`${styles.navItem} ${styles.navItemActive}`}>
            <i className="fa-brands fa-chrome" aria-hidden="true" />
            <span>SOCIAL MEDIA</span>
          </Link>

          <Link href="/ecosystem" className={styles.navItem}>
            <i className="fa-solid fa-house" aria-hidden="true" />
            <span>HOME</span>
          </Link>
        </nav>
      </div>
    </main>
  );
}
