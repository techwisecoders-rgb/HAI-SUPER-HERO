"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PinnedPostCard } from "../../components/PinnedPostCard";
import { ShareSheet, type SharePayload } from "../../components/ShareSheet";
import { getPostSharePath, getPostShareUrl } from "../../lib/share-urls";
import {
  DiaryEntry,
  DiaryFeedCard,
  InvitationCard,
  InvitationFeedCard,
  LetterEntry,
  LetterFeedCard,
  NewsArticle,
  NewsFeedCard,
} from "../../components/HomeEcosystemCards";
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
  created_at?: string | null;
}

type FeedItem =
  | { kind: "post"; key: string; sortText: string; ts: number; data: UniversePost }
  | { kind: "diary"; key: string; sortText: string; ts: number; data: DiaryEntry }
  | { kind: "letter"; key: string; sortText: string; ts: number; data: LetterEntry }
  | { kind: "invitation"; key: string; sortText: string; ts: number; data: InvitationCard }
  | { kind: "news"; key: string; sortText: string; ts: number; data: NewsArticle };

function parseTimestamp(raw?: string | null, fallbackDate?: string | null): number {
  if (raw) {
    const t = Date.parse(raw);
    if (!Number.isNaN(t)) return t;
  }
  if (fallbackDate) {
    const t = Date.parse(fallbackDate);
    if (!Number.isNaN(t)) return t;
  }
  return 0;
}

/**
 * Round-robin home feed algorithm:
 * 1. Sorts each content bucket (post, diary, letter, invitation, news) newest-first.
 * 2. Orders the bucket rotation by the newest item in each bucket so the most recent
 *    content always appears first at the top.
 * 3. Interleaves one item from each non-empty bucket per round until all items are shown.
 */
function buildRoundRobinFeed(buckets: FeedItem[][]): FeedItem[] {
  const activeBuckets = buckets
    .map((bucket) => [...bucket].sort((a, b) => b.ts - a.ts))
    .filter((bucket) => bucket.length > 0);

  // Start rotation with whichever type has the most recent item overall
  activeBuckets.sort((a, b) => (b[0]?.ts ?? 0) - (a[0]?.ts ?? 0));

  const maxLen = activeBuckets.reduce((max, b) => Math.max(max, b.length), 0);
  const result: FeedItem[] = [];

  for (let round = 0; round < maxLen; round += 1) {
    for (const bucket of activeBuckets) {
      if (round < bucket.length) {
        result.push(bucket[round]);
      }
    }
  }

  return result;
}

export default function UniverseClient() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [sortMenuOpen, setSortMenuOpen] = useState(false);
  const [sortMode, setSortMode] = useState<"default" | "az">("default");

  const [accounts, setAccounts] = useState<UniverseAccount[]>([]);
  const [posts, setPosts] = useState<UniversePost[]>([]);
  const [diaryEntries, setDiaryEntries] = useState<DiaryEntry[]>([]);
  const [letterEntries, setLetterEntries] = useState<LetterEntry[]>([]);
  const [invitationEntries, setInvitationEntries] = useState<InvitationCard[]>([]);
  const [newsEntries, setNewsEntries] = useState<NewsArticle[]>([]);

  const [loading, setLoading] = useState(true);
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [repostedIds, setRepostedIds] = useState<Record<string, boolean>>({});
  const [activeSlot, setActiveSlot] = useState<number | null>(null);
  const [sharePayload, setSharePayload] = useState<SharePayload | null>(null);
  const longPressRef = useRef<number | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    let cancelled = false;

    const loadEco = async <T,>(type: string): Promise<T[]> => {
      try {
        const res = await fetch(`/api/ecosystem?type=${type}`, { cache: "no-store" });
        if (!res.ok) return [];
        const data = (await res.json()) as { entries?: T[] } | null;
        return Array.isArray(data?.entries) ? data.entries : [];
      } catch {
        return [];
      }
    };

    Promise.all([
      fetch("/api/universe", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .catch(() => null) as Promise<{ accounts?: UniverseAccount[]; posts?: UniversePost[] } | null>,
      loadEco<DiaryEntry>("diary"),
      loadEco<LetterEntry>("letter"),
      loadEco<InvitationCard>("invitations"),
      loadEco<NewsArticle>("news"),
    ])
      .then(([universeData, diary, letter, invitations, news]) => {
        if (cancelled) return;
        setAccounts(Array.isArray(universeData?.accounts) ? universeData.accounts : []);
        setPosts(Array.isArray(universeData?.posts) ? universeData.posts : []);
        setDiaryEntries(diary);
        setLetterEntries(letter);
        setInvitationEntries(invitations);
        setNewsEntries(news);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      if (longPressRef.current !== null) window.clearTimeout(longPressRef.current);
    };
  }, []);

  const feedItems = useMemo<FeedItem[]>(() => {
    const q = query.trim().toLowerCase();

    const postItems: FeedItem[] = posts
      .filter(
        (p) =>
          !q ||
          (p.name ?? "").toLowerCase().includes(q) ||
          (p.model_handle ?? "").toLowerCase().includes(q) ||
          (p.body ?? "").toLowerCase().includes(q),
      )
      .map((p) => ({
        kind: "post",
        key: `post-${p.id}`,
        sortText: p.name,
        ts: parseTimestamp(p.created_at, p.post_date),
        data: p,
      }));

    const diaryItems: FeedItem[] = diaryEntries
      .filter(
        (d) =>
          !q ||
          (d.name ?? "").toLowerCase().includes(q) ||
          (d.model_handle ?? "").toLowerCase().includes(q) ||
          (d.body ?? "").toLowerCase().includes(q),
      )
      .map((d) => ({
        kind: "diary",
        key: `diary-${d.id}`,
        sortText: d.name,
        ts: parseTimestamp(d.created_at, d.entry_date),
        data: d,
      }));

    const letterItems: FeedItem[] = letterEntries
      .filter(
        (l) =>
          !q ||
          (l.from_sender ?? "").toLowerCase().includes(q) ||
          (l.to_recipient ?? "").toLowerCase().includes(q) ||
          (l.subject ?? "").toLowerCase().includes(q) ||
          (l.body ?? "").toLowerCase().includes(q),
      )
      .map((l) => ({
        kind: "letter",
        key: `letter-${l.id}`,
        sortText: l.from_sender || l.subject,
        ts: parseTimestamp(l.created_at, l.letter_date),
        data: l,
      }));

    const invitationItems: FeedItem[] = invitationEntries
      .filter(
        (i) =>
          !q ||
          (i.to_recipient ?? "").toLowerCase().includes(q) ||
          (i.subject ?? "").toLowerCase().includes(q) ||
          (i.body ?? "").toLowerCase().includes(q),
      )
      .map((i) => ({
        kind: "invitation",
        key: `invitation-${i.id}`,
        sortText: i.subject || i.to_recipient,
        ts: parseTimestamp(i.created_at),
        data: i,
      }));

    const newsItems: FeedItem[] = newsEntries
      .filter((n) => !q || (n.body ?? "").toLowerCase().includes(q))
      .map((n) => ({
        kind: "news",
        key: `news-${n.id}`,
        sortText: (n.body ?? "").slice(0, 40),
        ts: parseTimestamp(n.created_at),
        data: n,
      }));

    if (sortMode === "az") {
      return [...postItems, ...diaryItems, ...letterItems, ...invitationItems, ...newsItems].sort(
        (a, b) => a.sortText.localeCompare(b.sortText),
      );
    }

    return buildRoundRobinFeed([postItems, diaryItems, letterItems, invitationItems, newsItems]);
  }, [posts, diaryEntries, letterEntries, invitationEntries, newsEntries, query, sortMode]);

  const handleShare = (post: UniversePost) => {
    setSharePayload({
      title: post.name,
      text: post.body || post.model_handle,
      url: getPostShareUrl(post.id),
    });
  };

  const clearLongPress = () => {
    if (longPressRef.current !== null) {
      window.clearTimeout(longPressRef.current);
      longPressRef.current = null;
    }
    touchStartRef.current = null;
  };

  const handlePostTouchStart = (e: React.TouchEvent<HTMLElement>, post: UniversePost) => {
    const touch = e.touches[0];
    if (!touch) return;
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
    clearLongPress();
    longPressRef.current = window.setTimeout(() => {
      handleShare(post);
      longPressRef.current = null;
    }, 500);
  };

  const handlePostTouchMove = (e: React.TouchEvent<HTMLElement>) => {
    const start = touchStartRef.current;
    const touch = e.touches[0];
    if (!start || !touch) return;
    if (Math.abs(touch.clientX - start.x) > 10 || Math.abs(touch.clientY - start.y) > 10) {
      clearLongPress();
    }
  };

  const handleDownload = (post: UniversePost) => {
    const content = [
      post.name,
      `${post.model_handle}  ${post.post_date}`,
      getPostShareUrl(post.id),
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

  const totalRawCount =
    posts.length +
    diaryEntries.length +
    letterEntries.length +
    invitationEntries.length +
    newsEntries.length;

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
              placeholder="SEARCH AI CONVERSATIONS.."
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

        {/* Profile Image Strip — reserved fixed slot so pinned card never shifts on load */}
        <section className={styles.yellowStrip} aria-label="AI account profiles">
          {accounts.length > 0 && (() => {
              const tileCount = accounts.length;
              const stepSeconds = 1.6;
              const loopDuration = Math.max(tileCount, 2) * stepSeconds;
              return (
                <div
                  className={styles.yellowTrack}
                  style={{ animationDuration: `${loopDuration.toFixed(2)}s` }}
                >
                  {[0, 1].map((copyIdx) =>
                    accounts.map((account, slot) => {
                      const isActive = activeSlot === slot;
                      const isEvenPosition = slot % 2 === 1;
                      return (
                        <button
                          key={`${copyIdx}-${account.id}`}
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
                            setQuery(isActive ? "" : account.name);
                          }}
                          aria-label={`Filter ${account.name}`}
                          title={account.name}
                        >
                          {account.avatar_url ? (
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

        {/* AI Home Feed — Pinned banner first, then round-robin interleaved feed */}
        <section className={styles.feed} aria-label="AI Universe feed">
          <PinnedPostCard feedTargetId="ai-live-feed" />

          <div id="ai-live-feed" />

          {feedItems.map((item) => {
            if (item.kind === "diary") {
              return <DiaryFeedCard key={item.key} diary={item.data} />;
            }
            if (item.kind === "letter") {
              return <LetterFeedCard key={item.key} letter={item.data} />;
            }
            if (item.kind === "invitation") {
              return <InvitationFeedCard key={item.key} invite={item.data} />;
            }
            if (item.kind === "news") {
              return <NewsFeedCard key={item.key} news={item.data} />;
            }

            const post = item.data;
            const liked = Boolean(likedIds[post.id]);
            const reposted = Boolean(repostedIds[post.id]);
            const likeCount = post.likes + (liked ? 1 : 0);
            const repostCount = post.reposts + (reposted ? 1 : 0);
            const value = post.body;

            return (
              <article
                key={item.key}
                className={styles.socialPostCard}
                onDoubleClick={() => handleShare(post)}
                onTouchStart={(e) => handlePostTouchStart(e, post)}
                onTouchMove={handlePostTouchMove}
                onTouchEnd={clearLongPress}
                onTouchCancel={clearLongPress}
              >
                <div className={styles.postHeader}>
                  <div className={styles.postAvatar}>
                    {(() => {
                      const matchedAccount =
                        (post.account_id
                          ? accounts.find((a) => a.id === post.account_id)
                          : undefined) ??
                        accounts.find(
                          (a) => (a.name ?? "").trim().toLowerCase() === (post.name ?? "").trim().toLowerCase(),
                        ) ??
                        accounts.find((a) =>
                          (a.model_handles ?? []).some(
                            (h) => (h ?? "").trim().toLowerCase() === (post.model_handle ?? "").trim().toLowerCase(),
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

                    <button
                      type="button"
                      className={styles.actionBtn}
                      onClick={() => router.push(getPostSharePath(post.id))}
                      aria-label="Comment"
                      title="Comment"
                    >
                      <i className="fa-regular fa-comment" aria-hidden="true" />
                    </button>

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
                      onClick={() => handleShare(post)}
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
            );
          })}

          {loading && <p className={styles.emptyState}>Loading AI posts...</p>}

          {!loading && feedItems.length === 0 && (
            <p className={styles.emptyState}>
              {totalRawCount === 0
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
      <ShareSheet payload={sharePayload} onClose={() => setSharePayload(null)} />
    </main>
  );
}
