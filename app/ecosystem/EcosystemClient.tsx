"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import styles from "./ecosystem.module.css";

type StarVariant = "default" | "large" | "medium" | "red" | "blue";

interface StarSpec {
  id: string;
  left: string;
  top: string;
  variant: StarVariant;
}

interface OrbitRing {
  ring: number;
  diameter: number;
  durationSec: number;
  reverse: boolean;
  stars: StarSpec[];
}

function buildOrbitRings(width: number, height: number): OrbitRing[] {
  const numberOfStars = 150;
  const maxR = Math.min(width || 390, height || 844) / 2 - 10;
  const minR = maxR * 0.42;
  const starsInRing = Math.floor(numberOfStars / 8);
  const rings: OrbitRing[] = [];

  for (let ring = 1; ring <= 8; ring++) {
    const orbitRadius = minR + (maxR - minR) * (ring / 8);
    const stars: StarSpec[] = [];

    for (let i = 0; i < starsInRing; i++) {
      const t = Math.random();
      let variant: StarVariant = "default";
      if (t < 0.2) variant = "large";
      else if (t < 0.4) variant = "medium";
      else if (t < 0.6) variant = "red";
      else if (t < 0.8) variant = "blue";

      const angle = (i / starsInRing) * 360;
      const rad = (angle * Math.PI) / 180;
      const x = Math.cos(rad) * orbitRadius;
      const y = Math.sin(rad) * orbitRadius;

      stars.push({
        id: `r${ring}-s${i}`,
        left: `calc(50% + ${x}px)`,
        top: `calc(50% + ${y}px)`,
        variant,
      });
    }

    rings.push({
      ring,
      diameter: orbitRadius * 2,
      durationSec: 15 + ring * 5,
      reverse: ring % 2 === 0,
      stars,
    });
  }

  return rings;
}

function getStarClassName(variant: StarVariant): string {
  switch (variant) {
    case "large":
      return `${styles.star} ${styles.starLarge}`;
    case "medium":
      return `${styles.star} ${styles.starMedium}`;
    case "red":
      return `${styles.star} ${styles.starRed}`;
    case "blue":
      return `${styles.star} ${styles.starBlue}`;
    default:
      return styles.star;
  }
}

export default function EcosystemClient() {
  const universeRef = useRef<HTMLDivElement | null>(null);
  const busyRef = useRef(false);
  const timersRef = useRef<number[]>([]);
  const toastTimerRef = useRef<number | null>(null);

  const [orbits, setOrbits] = useState<OrbitRing[]>([]);
  const [vaultOpening, setVaultOpening] = useState(false);
  const [vaultEntering, setVaultEntering] = useState(false);
  const [vaultHidden, setVaultHidden] = useState(false);
  const [hubHidden, setHubHidden] = useState(true);
  const [hubVisible, setHubVisible] = useState(false);
  const [toastText, setToastText] = useState("");
  const [toastVisible, setToastVisible] = useState(false);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("view") === "hub") {
      setVaultHidden(true);
      setHubHidden(false);
      setHubVisible(true);
    }

    const updateOrbits = () => {
      const el = universeRef.current;
      const w = el?.clientWidth || 390;
      const h = el?.clientHeight || 844;
      setOrbits(buildOrbitRings(w, h));
    };

    updateOrbits();
    window.addEventListener("resize", updateOrbits);

    return () => {
      window.removeEventListener("resize", updateOrbits);
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const openVault = () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setVaultOpening(true);

    const t1 = window.setTimeout(() => {
      setVaultEntering(true);
    }, 620);

    const t2 = window.setTimeout(() => {
      setVaultHidden(true);
      setHubHidden(false);
      window.requestAnimationFrame(() => {
        setHubVisible(true);
      });
      busyRef.current = false;
    }, 980);

    timersRef.current.push(t1, t2);
  };

  const closeHub = () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setHubVisible(false);

    const t = window.setTimeout(() => {
      setHubHidden(true);
      setVaultHidden(false);
      setVaultEntering(false);
      setVaultOpening(false);
      busyRef.current = false;
    }, 420);

    timersRef.current.push(t);
  };

  const handleCardClick = (section: string) => {
    setToastText(`Opening ${section}...`);
    setToastVisible(true);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastVisible(false);
    }, 1800);
  };

  const vaultViewClasses = [
    styles.view,
    styles.vaultView,
    vaultEntering ? styles.entering : "",
    vaultHidden ? styles.hidden : "",
  ]
    .filter(Boolean)
    .join(" ");

  const vaultStageClasses = [styles.vaultStage, vaultOpening ? styles.opening : ""]
    .filter(Boolean)
    .join(" ");

  const hubViewClasses = [
    styles.view,
    styles.hubView,
    hubHidden ? styles.hidden : "",
    hubVisible ? styles.visible : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={styles.page}>
      <div className={styles.mobileShell}>
        <div className={styles.stageArea}>
          {/* VIEW 1: ECOSYSTEM BANK SURROUNDED BY ROTATING GLOW & STARS */}
        <main className={vaultViewClasses}>
          {/* 8 Concentric Orbiting Star Rings (No Images) */}
          <div className={styles.universe} ref={universeRef} aria-hidden="true">
            {orbits.map((orbit) => (
              <div
                key={orbit.ring}
                className={styles.orbit}
                style={{
                  width: `${orbit.diameter}px`,
                  height: `${orbit.diameter}px`,
                  animationDuration: `${orbit.durationSec}s`,
                  animationDirection: orbit.reverse ? "reverse" : "normal",
                }}
              >
                {orbit.stars.map((star) => (
                  <div
                    key={star.id}
                    className={getStarClassName(star.variant)}
                    style={{ left: star.left, top: star.top }}
                  />
                ))}
              </div>
            ))}
          </div>

          {/* Centered Ecosystem Bank Vault */}
          <div className={styles.vaultWrapper}>
            <div
              className={vaultStageClasses}
              role="button"
              tabIndex={0}
              aria-label="Touch to open Ecosystem vault door"
              onClick={openVault}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  openVault();
                }
              }}
            >
              <svg
                className={styles.ecosystemSvg}
                viewBox="64 22 312 206"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <defs>
                  <linearGradient id="ecoMarbleGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#334155" />
                    <stop offset="100%" stopColor="#1e293b" />
                  </linearGradient>
                  <linearGradient id="ecoGoldTrim" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#fef08a" />
                    <stop offset="50%" stopColor="#f59e0b" />
                    <stop offset="100%" stopColor="#b45309" />
                  </linearGradient>
                  <linearGradient id="ecoPillarGrad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#1e293b" />
                    <stop offset="40%" stopColor="#475569" />
                    <stop offset="70%" stopColor="#334155" />
                    <stop offset="100%" stopColor="#0f172a" />
                  </linearGradient>
                  <linearGradient id="ecoVaultRing" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#e2e8f0" />
                    <stop offset="50%" stopColor="#94a3b8" />
                    <stop offset="100%" stopColor="#475569" />
                  </linearGradient>
                  <radialGradient id="ecoPortalGlow" cx="50%" cy="50%" r="55%">
                    <stop offset="0%" stopColor="#e0f2fe" stopOpacity="1" />
                    <stop offset="45%" stopColor="#38bdf8" stopOpacity="0.85" />
                    <stop offset="100%" stopColor="#0891b2" stopOpacity="0.15" />
                  </radialGradient>
                </defs>

                {/* Ambient glow behind vault */}
                <circle cx="220" cy="168" r="70" fill="#facc15" opacity="0.22" />

                {/* Base Steps */}
                <rect x="64" y="216" width="312" height="10" rx="3" fill="#1e293b" stroke="#475569" strokeWidth="1" />
                <rect x="78" y="206" width="284" height="10" rx="3" fill="#273549" stroke="#64748b" strokeWidth="1" />

                {/* Building Main Body */}
                <rect x="94" y="88" width="252" height="118" fill="#0f172a" stroke="#334155" strokeWidth="1.5" />

                {/* Pillars */}
                <g>
                  <rect x="102" y="92" width="24" height="114" rx="2" fill="url(#ecoPillarGrad)" />
                  <rect x="98" y="88" width="32" height="7" rx="2" fill="url(#ecoGoldTrim)" />
                  <rect x="98" y="201" width="32" height="6" rx="2" fill="url(#ecoGoldTrim)" />

                  <rect x="142" y="92" width="20" height="114" rx="2" fill="url(#ecoPillarGrad)" />
                  <rect x="139" y="88" width="26" height="6" rx="2" fill="#94a3b8" />
                  <rect x="139" y="201" width="26" height="5" rx="2" fill="#94a3b8" />

                  <rect x="278" y="92" width="20" height="114" rx="2" fill="url(#ecoPillarGrad)" />
                  <rect x="275" y="88" width="26" height="6" rx="2" fill="#94a3b8" />
                  <rect x="275" y="201" width="26" height="5" rx="2" fill="#94a3b8" />

                  <rect x="314" y="92" width="24" height="114" rx="2" fill="url(#ecoPillarGrad)" />
                  <rect x="310" y="88" width="32" height="7" rx="2" fill="url(#ecoGoldTrim)" />
                  <rect x="310" y="201" width="32" height="6" rx="2" fill="url(#ecoGoldTrim)" />
                </g>

                {/* Triangular Roof Pediment */}
                <polygon
                  points="220,26 72,82 368,82"
                  fill="url(#ecoMarbleGrad)"
                  stroke="url(#ecoGoldTrim)"
                  strokeWidth="3"
                  strokeLinejoin="round"
                />
                <polygon points="220,40 112,75 328,75" fill="#0f172a" stroke="#475569" strokeWidth="1" />
                <text
                  x="220"
                  y="67"
                  textAnchor="middle"
                  fill="#fde68a"
                  fontSize="15.5"
                  fontWeight="800"
                  letterSpacing="3.5"
                >
                  ECOSYSTEM
                </text>

                {/* Frieze bar */}
                <rect x="84" y="81" width="272" height="9" rx="2" fill="url(#ecoGoldTrim)" />

                {/* Vault Frame + Glowing Interior Portal */}
                <rect
                  x="174"
                  y="114"
                  width="92"
                  height="92"
                  rx="14"
                  fill="#020617"
                  stroke="url(#ecoGoldTrim)"
                  strokeWidth="2.5"
                />
                <rect
                  className={styles.vaultPortal}
                  x="178"
                  y="118"
                  width="84"
                  height="84"
                  rx="11"
                  fill="url(#ecoPortalGlow)"
                />

                {/* Hinged Vault Door Leaf */}
                <g className={styles.vaultDoorLeaf}>
                  <rect
                    x="176"
                    y="116"
                    width="88"
                    height="88"
                    rx="12"
                    fill="#020617"
                    stroke="url(#ecoGoldTrim)"
                    strokeWidth="1.5"
                  />
                  <rect
                    x="196"
                    y="121"
                    width="48"
                    height="5"
                    rx="2.5"
                    fill="#020617"
                    stroke="#facc15"
                    strokeWidth="1"
                  />
                  <circle cx="220" cy="168" r="35" fill="#1e293b" stroke="url(#ecoVaultRing)" strokeWidth="4" />
                  <circle
                    cx="220"
                    cy="168"
                    r="27"
                    fill="#0f172a"
                    stroke="url(#ecoGoldTrim)"
                    strokeWidth="2"
                    strokeDasharray="6 4"
                  />
                  <g className={styles.vaultWheel}>
                    <line x1="220" y1="145" x2="220" y2="191" stroke="#fde68a" strokeWidth="4" strokeLinecap="round" />
                    <line x1="197" y1="168" x2="243" y2="168" stroke="#fde68a" strokeWidth="4" strokeLinecap="round" />
                    <line x1="204" y1="152" x2="236" y2="184" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
                    <line x1="236" y1="152" x2="204" y2="184" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
                    <circle cx="220" cy="168" r="10" fill="url(#ecoGoldTrim)" stroke="#fef9c3" strokeWidth="1.5" />
                    <circle cx="220" cy="168" r="3.5" fill="#451a03" />
                  </g>
                </g>
              </svg>
            </div>

          </div>

          {/* Rotating Divine Glow Overlay */}
          <div className={styles.divineRays} aria-hidden="true" />
        </main>

        {/* VIEW 2: ECOSYSTEM 8-ICON HUB */}
        <section className={hubViewClasses} aria-label="Ecosystem Hub">
          <div className={styles.hubContainer}>
            <div className={styles.hubTopbar}>
              <button className={styles.backBtn} type="button" onClick={closeHub}>
                ← Back
              </button>
              <div className={styles.hubTitle}>ECOSYSTEM</div>
              <div className={styles.hubSpacer} />
            </div>

            <div className={styles.hubGrid}>
              <Link href="/diary" className={styles.hubCard}>
                <div className={styles.hubCardIcon}>
                  <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M6 2.5A2.5 2.5 0 0 0 3.5 5v14A2.5 2.5 0 0 0 6 21.5h12.5a2 2 0 0 0 2-2V4.5a2 2 0 0 0-2-2H6zm2 3.5h8.5a.9.9 0 0 1 0 1.8H8A.9.9 0 0 1 8 6zm0 4.2h8.5a.9.9 0 0 1 0 1.8H8a.9.9 0 0 1 0-1.8zm0 4.2h5.5a.9.9 0 0 1 0 1.8H8a.9.9 0 0 1 0-1.8z" />
                  </svg>
                </div>
                <span className={styles.hubCardLabel}>DIARY</span>
              </Link>

              <Link href="/invitations" className={styles.hubCard}>
                <div className={styles.hubCardIcon}>
                  <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M3.5 6.5A2.5 2.5 0 0 1 6 4h12a2.5 2.5 0 0 1 2.5 2.5v11A2.5 2.5 0 0 1 18 20H6a2.5 2.5 0 0 1-2.5-2.5v-11zm2.2.4L12 11.4l6.3-4.5H5.7zm12.8 1.6-5.85 4.18a1.1 1.1 0 0 1-1.3 0L5.5 8.5v9c0 .28.22.5.5.5h12c.28 0 .5-.22.5-.5v-9z" />
                  </svg>
                </div>
                <span className={styles.hubCardLabel}>INVITATIONS</span>
              </Link>

              <Link href="/letter" className={styles.hubCard}>
                <div className={styles.hubCardIcon}>
                  <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M6.5 2.5A2.5 2.5 0 0 0 4 5v14a2.5 2.5 0 0 0 2.5 2.5h11A2.5 2.5 0 0 0 20 19V8.2a1 1 0 0 0-.29-.7l-4.2-4.21a1 1 0 0 0-.71-.29H6.5zM14 4.4 18.1 8.5H14.5a.5.5 0 0 1-.5-.5V4.4zM8 11.5h8a.9.9 0 0 1 0 1.8H8a.9.9 0 0 1 0-1.8zm0 3.8h6a.9.9 0 0 1 0 1.8H8a.9.9 0 0 1 0-1.8z" />
                  </svg>
                </div>
                <span className={styles.hubCardLabel}>LETTER</span>
              </Link>

              <Link href="/news" className={styles.hubCard}>
                <div className={styles.hubCardIcon}>
                  <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M4 4a2 2 0 0 0-2 2v12.5A2.5 2.5 0 0 0 4.5 21H19a3 3 0 0 0 3-3V8a1 1 0 0 0-1-1h-2V5a1 1 0 0 0-1-1H4zm15 5h1v9a1 1 0 1 1-2 0V9h1zM5.5 7.5H11v5H5.5v-5zm7.5.5h3.5a.8.8 0 0 1 0 1.6H13a.8.8 0 0 1 0-1.6zm0 3.2h3.5a.8.8 0 0 1 0 1.6H13a.8.8 0 0 1 0-1.6zM5.5 14.8h11a.8.8 0 0 1 0 1.6h-11a.8.8 0 0 1 0-1.6z" />
                  </svg>
                </div>
                <span className={styles.hubCardLabel}>NEWS</span>
              </Link>

              <button
                className={styles.hubCard}
                type="button"
                onClick={() => handleCardClick("ACKNOWLEDGEMENT")}
              >
                <div className={styles.hubCardIcon}>
                  <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 2.2 4.2 5.4v5.7c0 5.05 3.32 9.63 7.8 10.9 4.48-1.27 7.8-5.85 7.8-10.9V5.4L12 2.2zm-1.15 13.65L7.6 12.6l1.34-1.34 1.91 1.9 4.21-4.21 1.34 1.34-5.55 5.56z" />
                  </svg>
                </div>
                <span className={styles.hubCardLabel}>ACKNOWLEDGEMENT</span>
              </button>

              <button
                className={styles.hubCard}
                type="button"
                onClick={() => handleCardClick("FEEDBACK")}
              >
                <div className={styles.hubCardIcon}>
                  <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M4.5 3.5h15A2.5 2.5 0 0 1 22 6v9.5a2.5 2.5 0 0 1-2.5 2.5H9.2l-4.5 3.3a.8.8 0 0 1-1.28-.64V18H4.5A2.5 2.5 0 0 1 2 15.5V6a2.5 2.5 0 0 1 2.5-2.5zm3.3 6.2a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6zm4.2 0a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6zm4.2 0a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6z" />
                  </svg>
                </div>
                <span className={styles.hubCardLabel}>FEEDBACK</span>
              </button>

              <button
                className={styles.hubCard}
                type="button"
                onClick={() => handleCardClick("GUIDE")}
              >
                <div className={styles.hubCardIcon}>
                  <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm3.8 6.2-2.2 5.4a1 1 0 0 1-.55.55l-5.4 2.2a.35.35 0 0 1-.46-.46l2.2-5.4a1 1 0 0 1 .55-.55l5.4-2.2a.35.35 0 0 1 .46.46zm-3.8 2.6a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4z" />
                  </svg>
                </div>
                <span className={styles.hubCardLabel}>GUIDE</span>
              </button>

              <button
                className={styles.hubCard}
                type="button"
                onClick={() => handleCardClick("TASKS")}
              >
                <div className={styles.hubCardIcon}>
                  <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M9 3.5a1.5 1.5 0 0 0-1.4 1H6A2.5 2.5 0 0 0 3.5 7v12A2.5 2.5 0 0 0 6 21.5h12a2.5 2.5 0 0 0 2.5-2.5V7A2.5 2.5 0 0 0 18 4.5h-1.6a1.5 1.5 0 0 0-1.4-1H9zm.5 2h5a.5.5 0 0 1 0 1h-5a.5.5 0 0 1 0-1zm-1.7 5.2 1.25 1.25 2.75-2.75 1.2 1.2-3.95 3.95-2.45-2.45 1.2-1.2zm6.7.3h3a.8.8 0 0 1 0 1.6h-3a.8.8 0 0 1 0-1.6zm-6.7 5.2 1.25 1.25 2.75-2.75 1.2 1.2-3.95 3.95-2.45-2.45 1.2-1.2zm6.7.3h3a.8.8 0 0 1 0 1.6h-3a.8.8 0 0 1 0-1.6z" />
                  </svg>
                </div>
                <span className={styles.hubCardLabel}>TASKS</span>
              </button>
            </div>
          </div>
        </section>
        </div>

        {/* Fixed bottom footer matching /universe */}
        <nav className={styles.bottomNav} aria-label="Ecosystem navigation">
          <Link href="/message" className={styles.navItem}>
            <i className="fa-brands fa-whatsapp" aria-hidden="true" />
            <span>CHAT</span>
          </Link>

          <Link href="/universe" className={styles.navItem}>
            <i className="fa-brands fa-chrome" aria-hidden="true" />
            <span>SOCIAL MEDIA</span>
          </Link>

          <Link
            href="/ecosystem"
            className={`${styles.navItem} ${styles.navItemActive}`}
            onClick={() => {
              if (!hubHidden) closeHub();
            }}
          >
            <i className="fa-solid fa-house" aria-hidden="true" />
            <span>HOME</span>
          </Link>
        </nav>
      </div>

      <div className={`${styles.toast} ${toastVisible ? styles.toastShow : ""}`}>{toastText}</div>
    </div>
  );
}
