"use client";

import { useEffect } from "react";

/**
 * Ensures client navigations that preserve the previous scroll position
 * (for example after a Server Action redirect) start at the top.
 */
export function ScrollToTop() {
  useEffect(() => {
    const root = document.documentElement;
    const previous = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    window.scrollTo(0, 0);
    root.style.scrollBehavior = previous;
  }, []);

  return null;
}
