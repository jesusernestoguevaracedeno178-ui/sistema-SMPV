import { useSyncExternalStore } from "react";

function getServerSnapshot(): boolean {
  return false;
}

function subscribeToMatchMedia(callback: () => void): () => void {
  const mediaQuery = window.matchMedia("(max-width: 767px)");
  mediaQuery.addEventListener("change", callback);
  return () => mediaQuery.removeEventListener("change", callback);
}

function getSnapshot(): boolean {
  return window.matchMedia("(max-width: 767px)").matches;
}

/**
 * Returns `true` when the viewport is 767px or narrower (mobile).
 * Uses `useSyncExternalStore` for tear-free, concurrent-safe reads
 * from `window.matchMedia`.
 */
export function useIsMobile(): boolean {
  return useSyncExternalStore(subscribeToMatchMedia, getSnapshot, getServerSnapshot);
}
