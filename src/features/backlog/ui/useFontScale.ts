import { useEffect } from "react";
import { normalizeFontScale } from "../../../shared/kernel/themePreferences";
export function useFontScale(value: unknown) {
  useEffect(() => {
    const root = document.documentElement;
    const previous = root.style.fontSize;
    root.style.fontSize = normalizeFontScale(value) * 100 + "%";
    return () => {
      root.style.fontSize = previous;
    };
  }, [value]);
}
