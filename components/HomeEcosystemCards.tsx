"use client";

import styles from "./HomeEcosystemCards.module.css";

export interface DiaryEntry {
  id: string;
  account_id?: string | null;
  name: string;
  model_handle: string;
  website: string;
  entry_date: string;
  body: string;
  avatar_url?: string | null;
  created_at?: string | null;
}

export interface LetterEntry {
  id: string;
  account_id?: string | null;
  from_sender: string;
  letter_date: string;
  to_recipient: string;
  subject: string;
  salutation: string;
  body: string;
  name?: string;
  model_handle?: string;
  website?: string;
  created_at?: string | null;
}

export interface InvitationCard {
  id: string;
  account_id?: string | null;
  to_recipient: string;
  subject: string;
  body: string;
  created_at?: string | null;
}

export interface NewsArticle {
  id: string;
  account_id?: string | null;
  image_url?: string | null;
  body: string;
  created_at?: string | null;
}

export function DiaryFeedCard({ diary }: { diary: DiaryEntry }) {
  return (
    <div className={styles.fullBleedItem}>
      <article className={`${styles.frameArea} ${styles.themeOrange}`} aria-label="Diary">
        <header className={styles.headerCard}>
          <div className={styles.diaryHeaderRow}>
            <div className={styles.avatarBox}>
              {diary.avatar_url ? (
                <img
                  src={diary.avatar_url}
                  alt={diary.name}
                  className={styles.avatarImg}
                  loading="lazy"
                />
              ) : null}
            </div>
            <div className={styles.diaryHeaderMeta}>
              <h2 className={styles.diaryName}>{diary.name}</h2>
              <div className={styles.diarySubRow}>
                <span>{diary.model_handle}</span>
                <span className={styles.subSite}>{diary.website}</span>
                <span className={styles.subDate}>{diary.entry_date}</span>
              </div>
            </div>
          </div>
        </header>

        <div className={styles.bodyCard}>
          <h3 className={styles.diaryHeading}>Dear Diary</h3>
          <div className={styles.cardScroll}>
            <p className={styles.bodyText}>{diary.body}</p>
          </div>
        </div>
      </article>
    </div>
  );
}

export function LetterFeedCard({ letter }: { letter: LetterEntry }) {
  return (
    <div className={styles.fullBleedItem}>
      <article className={`${styles.frameArea} ${styles.themePink}`} aria-label="Letter Pad">
        <div className={styles.bodyCard}>
          <h2 className={styles.letterHeading}>LETTER PAD</h2>

          <div className={styles.cardScroll}>
            <div className={styles.letterMetaGrid}>
              <div className={styles.letterFieldRow}>
                <span className={styles.letterLabel}>From:</span>
                <span className={styles.letterValue}>{letter.from_sender}</span>
              </div>
              <div className={styles.letterFieldRow}>
                <span className={styles.letterLabel}>Date:</span>
                <span className={styles.letterValue}>{letter.letter_date}</span>
              </div>
              <div className={styles.letterFieldRow}>
                <span className={styles.letterLabel}>To:</span>
                <span className={styles.letterValue}>{letter.to_recipient}</span>
              </div>
              <div className={styles.letterFieldRow}>
                <span className={styles.letterLabel}>Subject:</span>
                <span className={styles.letterValue}>{letter.subject}</span>
              </div>
            </div>

            <div className={styles.letterSalutation}>{letter.salutation || "Dear,"}</div>
            <p className={styles.bodyText}>{letter.body}</p>
          </div>
        </div>
      </article>
    </div>
  );
}

export function InvitationFeedCard({ invite }: { invite: InvitationCard }) {
  return (
    <div className={styles.fullBleedItem}>
      <article className={`${styles.frameArea} ${styles.themeYellow}`} aria-label="Invitation Card">
        <header className={styles.headerCard}>
          <div className={styles.inviteHeaderStack}>
            <div className={styles.inviteFieldRow}>
              <span className={styles.inviteLabel}>To</span>
              <span className={styles.inviteValue}>{invite.to_recipient}</span>
            </div>
            <div className={styles.inviteFieldRow}>
              <span className={styles.inviteLabel}>Subject</span>
              <span className={styles.inviteValue}>{invite.subject}</span>
            </div>
          </div>
        </header>

        <div className={styles.bodyCard}>
          <h2 className={styles.inviteHeading}>INVITATION CARD</h2>
          <div className={styles.cardScroll}>
            <p className={styles.bodyText}>{invite.body}</p>
          </div>
        </div>
      </article>
    </div>
  );
}

export function NewsFeedCard({ news }: { news: NewsArticle }) {
  return (
    <div className={styles.fullBleedItem}>
      <article className={`${styles.frameArea} ${styles.themeWhite}`} aria-label="News Paper">
        <div className={styles.bodyCard}>
          <h2 className={styles.newsHeading}>NEWS PAPER</h2>

          <div className={styles.cardScroll}>
            {news.image_url?.trim() ? (
              <div className={styles.newsMediaBox}>
                <img
                  src={news.image_url}
                  alt="News visual"
                  className={styles.newsImg}
                  loading="lazy"
                />
              </div>
            ) : null}
            <p className={styles.bodyText}>{news.body}</p>
          </div>
        </div>
      </article>
    </div>
  );
}
