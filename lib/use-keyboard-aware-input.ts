"use client";

// useKeyboardAwareInput
// Keeps the chat shell sized to the active visualViewport so the flex-bottom
// message bar always stays pinned right above the mobile keyboard without
// overlapping or scrolling with the message list.

import { useEffect, useRef } from "react";

export function useKeyboardAwareInput<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const el = ref.current;
    const shell = el?.parentElement;
    if (!el || !shell) return;

    const reposition = () => {
      const vv = (window as unknown as { visualViewport?: VisualViewport }).visualViewport;
      if (!vv) return;
      shell.style.height = `${vv.height}px`;
      shell.style.maxHeight = `${vv.height}px`;
      shell.style.top = `${vv.offsetTop}px`;
      shell.style.bottom = "auto";
    };

    const vv = (window as unknown as { visualViewport?: VisualViewport }).visualViewport;
    if (vv) {
      vv.addEventListener("resize", reposition);
      vv.addEventListener("scroll", reposition);
    }
    window.addEventListener("resize", reposition);
    reposition();

    return () => {
      if (vv) {
        vv.removeEventListener("resize", reposition);
        vv.removeEventListener("scroll", reposition);
      }
      window.removeEventListener("resize", reposition);
      shell.style.height = "";
      shell.style.maxHeight = "";
      shell.style.top = "";
      shell.style.bottom = "";
    };
  }, []);

  return ref;
}
