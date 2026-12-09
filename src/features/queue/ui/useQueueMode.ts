import { useSessionViewState } from "../../../shared/ui";
import type { QueueMode } from "./QueueModePicker";

export function useQueueMode() {
  const [stored, setMode] = useSessionViewState<QueueMode | "both">("queue:mode", "suggested");
  const mode: QueueMode = stored === "manual" ? "manual" : "suggested";
  return [mode, setMode] as const;
}
