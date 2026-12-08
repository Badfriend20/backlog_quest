import { useEffect, useState } from "react";
function keyFor(name: string) {
  try {
    return `backlog-quest:view:${sessionStorage.getItem("backlog-quest:active-workspace:v1") ?? "default"}:${name}`;
  } catch {
    return `backlog-quest:view:default:${name}`;
  }
}
export function useSessionViewState<T>(name: string, initial: T) {
  const [key] = useState(() => keyFor(name));
  const [value, setValue] = useState<T>(() => {
    try {
      const stored = sessionStorage.getItem(key);
      return stored === null ? initial : (JSON.parse(stored) as T);
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      sessionStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* UI state is optional. */
    }
  }, [key, value]);
  return [value, setValue] as const;
}
