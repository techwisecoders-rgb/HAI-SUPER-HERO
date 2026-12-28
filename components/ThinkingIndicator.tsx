"use client";

// ThinkingIndicator
//
// Vertical column of status-message bubbles shown after a user sends
// a message, until either:
//   * a real admin (human) reply arrives (sender_type === "admin"), or
//   * the parent unmounts it.
//
// An "auto" reply (sender_type === "auto") does NOT stop the indicator
// because a real human reply can still follow (this matches the
// reference HTML's behaviour where auto replies are shown in the same
// style as the thinking bubble).
//
// Behaviour:
//   * One bubble appears immediately with STATUS_MESSAGES[startIndex].
//   * Every STATUS_INTERVAL_MS, a new bubble is appended below the
//     existing ones with the next status message. Previous bubbles
//     STAY on screen (no disappearing).
//   * EVERY bubble shows the three-dot up-and-down animation
//     simultaneously (no "latest-only" highlighting).
//   * The cycle STOPS once the final STATUS_MESSAGES entry has been
//     shown — it does not loop back to the beginning. All 24 bubbles
//     remain on screen with the dots continuing to animate.
//   * When controlled via `startIndex` + `count`, the parent controls
//     which slice of STATUS_MESSAGES is displayed (used to continue the
//     cycle across multiple user messages sent before an admin reply).
//
// Strings may contain literal "\n" sequences; they render as line breaks
// because the .text CSS rule has `white-space: pre-line`.

import { useEffect, useState } from "react";
import styles from "./ThinkingIndicator.module.css";

export const STATUS_MESSAGES = [
  "YOUR SUPER HERO IS HERE...!!",
  "I WILL INCARNATE INTO THE \nMAHA AVATARS \nBASED UPON YOUR WISHES AND ALLOTED WORKS...",
  "INITIALIZING MY SUPER POWER...",
  "CONNECTING TO \nHUMAN INTELLIGENCE:\nI AM NOT THE AI, \nBUT HI, WHO CREATED AI...",
  "UNDERSTANDING YOUR MESSAGE...",
  "ANALYZING THE CONTEXT...",
  "PROCESSING THE DATA...",
  "CHECKING THE SERVER...",
  "SEARCHING FOR THE INFORMATION...",
  "RECEIVING THE SIGNALS...",
  "VERIFYING THE QUALITY...",
  "EVALUATING THE ANSWERS...",
  "ORGANIZING IN THE WAY...",
  "OPTIMIZING THE RESULTS...",
  "REFINING THE STRUCTURE...",
  "ASSEMBLING IN THE ORDER...",
  "ALMOST GETTING \nEVERYTHING READY...",
  "COMPLETING THE PROCESS...",
  "BUILDING THE RESPONSE...",
  "VALIDATING THE DETAILS...",
  "PERFORMING FINAL CHECKS...",
  "FINALIZING THE REPLY...",
  "PREPARING TO \nACCOMPLISH THE TASK...",
  "YOUR SUPER HERO IS READY \nTO DO YOUR WORK...",
];

/** Gap between successive status bubbles, in milliseconds. */
export const STATUS_INTERVAL_MS = 10_000;

interface Props {
  /** Optional aria label override. */
  label?: string;
  /** Starting index in STATUS_MESSAGES (defaults to 0). */
  startIndex?: number;
  /** Controlled bubble count. When provided, disables internal timer. */
  count?: number;
}

export function ThinkingIndicator({ label, startIndex = 0, count }: Props) {
  const isControlled = typeof count === "number";
  const maxAvailable = Math.max(0, STATUS_MESSAGES.length - startIndex);

  // Uncontrolled fallback: starts at 1 bubble and grows every STATUS_INTERVAL_MS.
  const [shown, setShown] = useState(maxAvailable > 0 ? 1 : 0);

  useEffect(() => {
    if (isControlled) return;
    if (maxAvailable <= 0) {
      setShown(0);
      return;
    }
    let cancelled = false;
    let n = 1;
    setShown(1);
    function tick() {
      if (cancelled) return;
      if (n >= maxAvailable) return; // cycle complete — stop
      n += 1;
      setShown(n);
      timeoutId = window.setTimeout(tick, STATUS_INTERVAL_MS);
    }
    let timeoutId = window.setTimeout(tick, STATUS_INTERVAL_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [isControlled, maxAvailable]);

  const total = Math.min(isControlled ? Math.max(0, count) : shown, maxAvailable);
  if (total <= 0) return null;

  const visibleMessages = STATUS_MESSAGES.slice(startIndex, startIndex + total);

  return (
    <div className={styles.stack} role="status" aria-live="polite" aria-label={label ?? "Thinking"}>
      {visibleMessages.map((msg, i) => (
        <div key={startIndex + i} className={styles.bubble}>
          {/* Every bubble shows the dots animation — no "latest-only"
              gating. The dots bounce up-and-down in unison across all
              bubbles. */}
          <div className={styles.dots} aria-hidden>
            <span className={styles.dot} />
            <span className={styles.dot} />
            <span className={styles.dot} />
          </div>
          <div className={styles.text}>{msg}</div>
        </div>
      ))}
    </div>
  );
}
