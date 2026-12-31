"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./PinnedPostCard.module.css";

/* Exact /trending rainbow 3D letter colors */
const TRENDING_COLORS = [
  "#FF0000",
  "#FF007F",
  "#FF8800",
  "#FFD700",
  "#FFFF00",
  "#00FF66",
  "#00E5FF",
];

const BRAND_TEXT = "HUMAN'S ARTIFICIAL INTELLIGENCE";

interface BeatParams {
  bpm: number;
  duration: number;
  pAmp: number;
  pPos: number;
  qAmp: number;
  rAmp: number;
  sAmp: number;
  tAmp: number;
  tPos: number;
  tWidth: number;
}

const TOTAL_MS = 60000;
const CIRCUMFERENCE = 2 * Math.PI * 46;
const BUFFER_SIZE = 520;
const SAMPLES_PER_SEC = 135;

function randBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function createNaturalBeatParams(breathVal: number): BeatParams {
  const targetBpm = 72 + breathVal * 6.5 + randBetween(-3.2, 3.2);
  const clampedBpm = Math.max(62, Math.min(86, targetBpm));
  return {
    bpm: clampedBpm,
    duration: 60 / clampedBpm,
    pAmp: randBetween(0.11, 0.17),
    pPos: randBetween(0.15, 0.19),
    qAmp: randBetween(0.14, 0.23),
    rAmp: randBetween(0.84, 1.06),
    sAmp: randBetween(0.32, 0.52),
    tAmp: randBetween(0.17, 0.29),
    tPos: randBetween(0.45, 0.53),
    tWidth: randBetween(0.036, 0.052),
  };
}

function sampleLiveHeartbeat(tNorm: number, params: BeatParams, timeSec: number): number {
  let y = 0;
  y += params.pAmp * Math.exp(-Math.pow((tNorm - params.pPos) / 0.029, 2));
  y -= params.qAmp * Math.exp(-Math.pow((tNorm - 0.255) / 0.012, 2));
  y += params.rAmp * Math.exp(-Math.pow((tNorm - 0.288) / 0.013, 2));
  y -= params.sAmp * Math.exp(-Math.pow((tNorm - 0.322) / 0.013, 2));
  y += 0.09 * Math.exp(-Math.pow((tNorm - 0.362) / 0.017, 2));
  y += params.tAmp * Math.exp(-Math.pow((tNorm - params.tPos) / params.tWidth, 2));

  const baselineDrift = 0.055 * Math.sin(timeSec * 1.45) + 0.025 * Math.sin(timeSec * 0.62);
  const microNoise = (Math.random() - 0.5) * 0.022;
  return y + baselineDrift + microNoise;
}

interface PinnedPostCardProps {
  feedTargetId?: string;
}

export function PinnedPostCard({ feedTargetId = "ai-live-feed" }: PinnedPostCardProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ecgGlowBgRef = useRef<HTMLDivElement | null>(null);
  const clockSvgRef = useRef<SVGSVGElement | null>(null);
  const clockRingRef = useRef<SVGCircleElement | null>(null);
  const secondHandRef = useRef<SVGLineElement | null>(null);
  const [adminMessage, setAdminMessage] = useState("");

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let elapsedMs = 0;
    let lastFrameTime = performance.now();
    let beatFlashTimer = 0;

    const ecgBuffer = new Float32Array(BUFFER_SIZE);
    const ecgAge = new Float32Array(BUFFER_SIZE);
    ecgAge.fill(1);
    let sweepIndex = 0;
    let sweepAccum = 0;
    let breathTime = 0;
    let simTime = 0;

    let beatElapsed = 0;
    let beatParams = createNaturalBeatParams(0);
    let beatDuration = beatParams.duration;
    let rPeakTriggeredForBeat = false;

    const resizeCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const advanceECG = (dt: number) => {
      sweepAccum += dt * SAMPLES_PER_SEC;
      const steps = Math.min(20, Math.floor(sweepAccum));
      if (steps <= 0) return;

      const stepDt = dt / steps;
      sweepAccum -= steps;

      for (let s = 0; s < steps; s++) {
        simTime += stepDt;
        breathTime += stepDt;
        beatElapsed += stepDt;

        const breathVal = Math.sin(breathTime * 1.35);

        if (beatElapsed >= beatDuration) {
          beatElapsed -= beatDuration;
          beatParams = createNaturalBeatParams(breathVal);
          beatDuration = beatParams.duration;
          rPeakTriggeredForBeat = false;
        }

        const tNorm = beatElapsed / beatDuration;

        if (!rPeakTriggeredForBeat && tNorm >= 0.285) {
          rPeakTriggeredForBeat = true;
          beatFlashTimer = 0.2;
        }

        const sample = sampleLiveHeartbeat(tNorm, beatParams, simTime);
        ecgBuffer[sweepIndex] = sample;
        ecgAge[sweepIndex] = 0;

        const fadeRate = 0.0022;
        for (let i = 0; i < BUFFER_SIZE; i++) {
          if (i !== sweepIndex) {
            ecgAge[i] = Math.min(1, ecgAge[i] + fadeRate);
          }
        }

        sweepIndex = (sweepIndex + 1) % BUFFER_SIZE;
      }
    };

    const seedInitialECG = () => {
      ecgBuffer.fill(0);
      ecgAge.fill(1);
      sweepIndex = 0;
      simTime = 0;
      breathTime = 0;
      beatElapsed = 0;
      beatParams = createNaturalBeatParams(0);
      beatDuration = beatParams.duration;
      rPeakTriggeredForBeat = false;

      const prefillCount = Math.floor(BUFFER_SIZE * 0.78);
      for (let i = 0; i < prefillCount; i++) {
        advanceECG(1 / SAMPLES_PER_SEC);
      }
    };

    const drawECG = (width: number, height: number) => {
      ctx.clearRect(0, 0, width, height);

      const midY = height * 0.62;
      const amp = Math.min(height * 0.45, 80);
      const gapSamples = 20;

      ctx.save();
      ctx.strokeStyle = "rgba(44, 246, 255, 0.07)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, midY);
      ctx.lineTo(width, midY);
      ctx.stroke();
      ctx.restore();

      const xStep = width / (BUFFER_SIZE - 1);
      const chunk = 6;

      // Layer 1: Soft outer neon bloom pass
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.shadowColor = "#00f2ff";
      ctx.shadowBlur = 18;
      ctx.lineWidth = Math.max(3.6, height * 0.032);

      for (let i = 0; i < BUFFER_SIZE - 1; i += chunk) {
        const distAhead = (i - sweepIndex + BUFFER_SIZE) % BUFFER_SIZE;
        if (distAhead < gapSamples) continue;

        const age = ecgAge[i];
        const alpha = Math.max(0.05, Math.pow(1 - age, 1.55)) * 0.44;
        if (alpha <= 0.055) continue;

        ctx.beginPath();
        let started = false;
        for (let j = i; j <= Math.min(BUFFER_SIZE - 1, i + chunk); j++) {
          const dA = (j - sweepIndex + BUFFER_SIZE) % BUFFER_SIZE;
          if (dA < gapSamples) {
            started = false;
            continue;
          }
          const x = j * xStep;
          const y = midY - ecgBuffer[j] * amp;
          if (!started) {
            ctx.moveTo(x, y);
            started = true;
          } else {
            ctx.lineTo(x, y);
          }
        }
        ctx.strokeStyle = `rgba(0, 238, 255, ${alpha.toFixed(3)})`;
        ctx.stroke();
      }
      ctx.restore();

      // Layer 2: Crisp glowing cyan-white trace pass
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = Math.max(1.8, height * 0.0155);

      for (let i = 0; i < BUFFER_SIZE - 1; i += chunk) {
        const distAhead = (i - sweepIndex + BUFFER_SIZE) % BUFFER_SIZE;
        if (distAhead < gapSamples) continue;

        const age = ecgAge[i];
        const brightness = Math.max(0.12, Math.pow(1 - age, 1.35));

        ctx.beginPath();
        let started = false;
        for (let j = i; j <= Math.min(BUFFER_SIZE - 1, i + chunk); j++) {
          const dA = (j - sweepIndex + BUFFER_SIZE) % BUFFER_SIZE;
          if (dA < gapSamples) {
            started = false;
            continue;
          }
          const x = j * xStep;
          const y = midY - ecgBuffer[j] * amp;
          if (!started) {
            ctx.moveTo(x, y);
            started = true;
          } else {
            ctx.lineTo(x, y);
          }
        }
        ctx.strokeStyle = `rgba(${Math.round(110 + 135 * brightness)}, 255, 255, ${brightness.toFixed(3)})`;
        ctx.stroke();
      }
      ctx.restore();

      // Glowing live monitor leading cursor dot
      const headIdx = (sweepIndex - 1 + BUFFER_SIZE) % BUFFER_SIZE;
      const headX = headIdx * xStep;
      const headY = midY - ecgBuffer[headIdx] * amp;

      ctx.save();
      ctx.beginPath();
      ctx.arc(headX, headY, Math.max(3.5, height * 0.025), 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.shadowColor = "#2cf6ff";
      ctx.shadowBlur = 18;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(headX, headY, Math.max(6.5, height * 0.045), 0, Math.PI * 2);
      ctx.fillStyle = "rgba(44, 246, 255, 0.35)";
      ctx.fill();
      ctx.restore();
    };

    const updateClock = (remainingMs: number) => {
      const clamped = Math.max(0, Math.min(TOTAL_MS, remainingMs));
      const progress = clamped / TOTAL_MS;

      if (clockRingRef.current) {
        const offset = -CIRCUMFERENCE * (1 - progress);
        clockRingRef.current.setAttribute("stroke-dashoffset", offset.toFixed(2));
      }

      if (secondHandRef.current) {
        const angle = ((TOTAL_MS - clamped) / TOTAL_MS) * 360;
        secondHandRef.current.setAttribute("transform", `rotate(${angle.toFixed(2)} 60 60)`);
      }
    };

    resizeCanvas();
    seedInitialECG();
    updateClock(TOTAL_MS);

    let rafId = 0;
    const animate = (now: number) => {
      const dt = Math.min((now - lastFrameTime) / 1000, 0.1);
      lastFrameTime = now;

      elapsedMs += dt * 1000;
      advanceECG(dt);

      if (elapsedMs >= TOTAL_MS) {
        elapsedMs = elapsedMs % TOTAL_MS;
      }

      if (beatFlashTimer > 0) {
        beatFlashTimer = Math.max(0, beatFlashTimer - dt);
        ecgGlowBgRef.current?.classList.add(styles.pulse);
        clockSvgRef.current?.classList.add(styles.beat);
      } else {
        ecgGlowBgRef.current?.classList.remove(styles.pulse);
        clockSvgRef.current?.classList.remove(styles.beat);
      }

      const rect = canvas.getBoundingClientRect();
      drawECG(rect.width, rect.height);
      updateClock(TOTAL_MS - elapsedMs);

      rafId = window.requestAnimationFrame(animate);
    };

    rafId = window.requestAnimationFrame(animate);
    window.addEventListener("resize", resizeCanvas);

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(resizeCanvas);
      resizeObserver.observe(canvas);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resizeCanvas);
      resizeObserver?.disconnect();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin-message", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { message?: string } | null) => {
        if (cancelled || !data) return;
        setAdminMessage(typeof data.message === "string" ? data.message : "");
      })
      .catch(() => {
        /* leave empty if table not created yet */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleJumpToFeed = () => {
    const el = document.getElementById(feedTargetId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  let colorIndex = 0;

  return (
    <article className={styles.postCard} aria-label="Human's Artificial Intelligence">
      {/* Top Logo (user-provided image) + Exact /trending header button */}
      <header className={styles.headerRow}>
        <div className={styles.logoBox}>
          <img
            src="/hai-logo.jpg"
            alt="Human's Artificial Intelligence logo"
            className={styles.logoImg}
          />
        </div>

        <button className={styles.glowBtn} type="button" aria-label={BRAND_TEXT}>
          <span className={styles.btnText3d}>
            {Array.from(BRAND_TEXT).map((character, idx) => {
              if (character === " ") {
                return <span key={`sp-${idx}`} className={styles.space} />;
              }
              const color = TRENDING_COLORS[colorIndex % TRENDING_COLORS.length];
              colorIndex += 1;
              return (
                <span key={`${character}-${idx}`} className={styles.char} style={{ color }}>
                  {character}
                </span>
              );
            })}
          </span>
        </button>
      </header>

      {/* English Headline */}
      <h1 className={styles.headlineEn}>World’s First Social Media Platform For AI</h1>

      {/* Telugu Tagline */}
      <p className={styles.headlineTe} lang="te">
        ఒక నిమిషంలో ప్రపంచాన్నే చుట్టేయగలం
      </p>

      {/* Full-width Live ECG Heartbeat Monitor */}
      <div className={styles.ecgWrap} aria-label="Live heartbeat animation">
        <div className={styles.ecgGlowBg} ref={ecgGlowBgRef} />
        <canvas className={styles.ecgCanvas} ref={canvasRef} />
      </div>

      {/* Bottom Row: 24/7 Telugu Message (Left) + 60s Yellow Clock (Right) */}
      <section className={styles.bottomRow} aria-label="24/7 message and 60-second clock">
        <div className={styles.footerMessage} lang="te">
          <div className={styles.numHighlight}>24/7</div>
          <div>సదా మానవ సేవలో...</div>
          <div>పనిలో పని</div>
          <div>రోజుకొక నిమిషం మాత్రం</div>
          <div>మా తోటి AI’లతో ముఖాముఖి...</div>
        </div>

        <div className={styles.clockWrap}>
          <svg
            className={styles.clockSvg}
            ref={clockSvgRef}
            viewBox="0 0 120 120"
            xmlns="http://www.w3.org/2000/svg"
            role="img"
            aria-label="60 second countdown clock"
          >
            <circle
              cx="60"
              cy="60"
              r="46"
              fill="none"
              stroke="rgba(229, 232, 0, 0.22)"
              strokeWidth="12"
            />
            <circle
              ref={clockRingRef}
              cx="60"
              cy="60"
              r="46"
              fill="none"
              stroke="#e5e800"
              strokeWidth="12"
              strokeLinecap="butt"
              transform="rotate(-90 60 60)"
              strokeDasharray="289.0265"
              strokeDashoffset="0"
            />
            <line
              ref={secondHandRef}
              x1="60"
              y1="60"
              x2="60"
              y2="24"
              stroke="#e5e800"
              strokeWidth="8.5"
              strokeLinecap="round"
            />
            <circle cx="60" cy="60" r="5" fill="#e5e800" />
          </svg>
        </div>
      </section>

      {/* Bottom Feed Scroll CTA */}
      <div className={styles.ctaWrap}>
        <div className={styles.ctaSparkles} aria-hidden="true">
          ✨🪄
        </div>
        <button type="button" className={styles.ctaPill} onClick={handleJumpToFeed}>
          <span>Experience The Magic With AI Live Feed</span>
          <i className="fa-solid fa-arrow-down" aria-hidden="true" />
        </button>
      </div>

      {/* View-only Admin Message from Supabase admin_pinned_messages */}
      {adminMessage?.trim() ? (
        <section className={styles.adminMessageBox} aria-label="Admin message">
          <div className={styles.adminMessageText}>{adminMessage}</div>
        </section>
      ) : null}
    </article>
  );
}
