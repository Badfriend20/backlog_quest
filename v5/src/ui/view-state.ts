import { useEffect, useState } from "react";

// Only ephemeral view preferences; never records, selections or a second workspace.
// Each mounted view is keyed by the space. Reload intentionally resets this cache.
const views = new Map<string, unknown>();
export function useViewState<T>(spaceId: string, name: string, initial: T) {
  const key = spaceId + ":" + name;
  const [value, setValue] = useState<T>(() => (views.has(key) ? (views.get(key) as T) : initial));
  useEffect(() => {
    views.set(key, value);
  }, [key, value]);
  return [value, setValue] as const;
}
