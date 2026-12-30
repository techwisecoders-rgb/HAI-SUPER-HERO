"use client";

import { useEffect } from "react";

export function ReloadToUniverse() {
  useEffect(() => {
    const pathname = window.location.pathname;
    if (pathname === "/universe" || pathname.startsWith("/admin")) {
      return;
    }

    let isReload = false;
    try {
      const entries = performance.getEntriesByType(
        "navigation",
      ) as PerformanceNavigationTiming[];
      if (entries.length > 0) {
        isReload = entries[0].type === "reload";
      } else {
        const legacy = (
          performance as Performance & { navigation?: { type?: number } }
        ).navigation;
        isReload = legacy?.type === 1;
      }
    } catch {
      isReload = false;
    }

    if (isReload) {
      window.location.replace("/universe");
    }
  }, []);

  return null;
}
