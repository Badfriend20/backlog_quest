import { useSyncExternalStore } from "react";
function subscribe(callback: () => void) {
  const media = window.matchMedia("(prefers-color-scheme: light)");
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}
function snapshot() {
  return (
    typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: light)").matches
  );
}
export function useSystemTheme() {
  return useSyncExternalStore(subscribe, snapshot, () => false);
}
