import { useState } from "react";
import type { Journey } from "../../../shared/kernel/quest";
import {
  selectableCopyDeviceIds,
  deviceName,
  nextGeneratedId,
} from "../../../shared/kernel/questSelectors";
import { createPlaythroughDraft } from "../domain/playthroughDraft";
import type { GameDraftController } from "./gameEditorControllerTypes";
import { UNKNOWN_GAME_RELATION } from "./gameEditorDraft";
import type { GameEditorProps, SavedMissionRelation } from "./gameEditorTypes";
import type { Activity } from "../../../shared/kernel/quest";

export function useGamePlaythroughsController({
  draft,
  setDraft,
  setTab,
  data,
  missionIntent,
  onResolveMissionRelation,
  initialEditingPlaythroughId,
  initialSnapshot,
}: GameDraftController &
  Pick<GameEditorProps, "data" | "missionIntent"> & {
    onResolveMissionRelation: (
      activity: Activity,
      missionId: string,
      relation: SavedMissionRelation
    ) => boolean;
    initialEditingPlaythroughId: string | null;
    initialSnapshot?: Journey[];
  }) {
  const [editingPlaythroughId, setEditingPlaythroughId] = useState<string | null>(
    initialEditingPlaythroughId
  );
  const [playthroughEditSnapshot, setPlaythroughEditSnapshot] = useState<Journey[] | undefined>(
    initialSnapshot
  );

  function addPlaythrough() {
    if (!draft.copies.length || !draft.contents.length) return;
    setPlaythroughEditSnapshot(structuredClone(draft.playthroughs));
    const allIds = data.games.flatMap(item => item.playthroughs.map(playthrough => playthrough.id));
    const playthrough = createPlaythroughDraft(data, draft, {
      id: nextGeneratedId("P", [...allIds, ...draft.playthroughs.map(candidate => candidate.id)]),
    });
    if (!playthrough) return;
    setDraft(current => ({
      ...current,
      playthroughs: [playthrough, ...current.playthroughs],
    }));
    setEditingPlaythroughId(playthrough.id);
    setTab("playthroughs");
  }

  function updatePlaythrough(playthroughId: string, patch: Partial<Journey>) {
    setDraft(current => ({
      ...current,
      playthroughs: current.playthroughs.map(playthrough => {
        if (playthrough.id !== playthroughId) return playthrough;
        const next = { ...playthrough, ...patch };
        if ("copyId" in patch) {
          const copy = current.copies.find(item => item.id === patch.copyId);
          if (copy) {
            const deviceIds = selectableCopyDeviceIds(data, copy);
            next.platform = copy.library;
            if (!next.deviceId || !deviceIds.includes(next.deviceId)) next.deviceId = deviceIds[0];
            next.device = next.deviceId ? deviceName(data, next.deviceId) : UNKNOWN_GAME_RELATION;
          } else {
            next.platform = UNKNOWN_GAME_RELATION;
            next.device = UNKNOWN_GAME_RELATION;
            next.deviceId = undefined;
          }
        }
        if ("deviceId" in patch) {
          next.device = patch.deviceId ? deviceName(data, patch.deviceId) : UNKNOWN_GAME_RELATION;
        }
        return next;
      }),
    }));
  }

  function beginPlaythroughEdit(playthroughId: string) {
    setPlaythroughEditSnapshot(structuredClone(draft.playthroughs));
    setEditingPlaythroughId(playthroughId);
  }

  function savePlaythroughEdit() {
    if (missionIntent?.kind === "playthrough" && editingPlaythroughId) {
      const playthrough = draft.playthroughs.find(item => item.id === editingPlaythroughId);
      if (!playthrough?.copyId) return;
      if (
        !onResolveMissionRelation(draft, missionIntent.mission.id, {
          kind: "playthrough",
          id: editingPlaythroughId,
        })
      )
        return;
    }
    setPlaythroughEditSnapshot(undefined);
    setEditingPlaythroughId(null);
  }

  function discardPlaythroughEdit() {
    if (playthroughEditSnapshot) {
      setDraft(current => ({
        ...current,
        playthroughs: structuredClone(playthroughEditSnapshot),
      }));
    }
    setPlaythroughEditSnapshot(undefined);
    setEditingPlaythroughId(null);
  }

  function removePlaythrough(playthroughId: string) {
    setDraft(current => ({
      ...current,
      playthroughs: current.playthroughs.filter(playthrough => playthrough.id !== playthroughId),
    }));
    setPlaythroughEditSnapshot(undefined);
    setEditingPlaythroughId(current => (current === playthroughId ? null : current));
  }

  return {
    editingPlaythroughId,
    beginPlaythroughEdit,
    savePlaythroughEdit,
    discardPlaythroughEdit,
    addPlaythrough,
    updatePlaythrough,
    removePlaythrough,
  };
}
