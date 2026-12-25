import { useMemo, useState } from "react";
import type { Activity, ActivityVariant, QuickVariantPreset } from "../../../shared/kernel/quest";
import {
  compatibleResourceIds,
  copyDeviceIds,
  deviceLabel,
  getSlotLabel,
  nextGeneratedId,
  selectExistingQuickCopyKeys,
  selectQuickCopyPresets,
  resolveCopyPlatform,
} from "../../../shared/kernel/questSelectors";
import { createGameCopyFromPreset } from "../domain/quickCopy";
import type { Dispatch, SetStateAction } from "react";
import {
  withCreationCatalog,
  type CreationCatalog,
  type CreateCatalogEntry,
} from "../../../shared/kernel/creationDraft";
import type { SavedMissionRelation } from "./gameEditorTypes";
import type { GameDraftController } from "./gameEditorControllerTypes";
import { createBlankCopy, UNKNOWN_GAME_RELATION } from "./gameEditorDraft";
import type { GameEditorProps } from "./gameEditorTypes";

export function useGameCopiesController({
  draft,
  setDraft,
  setTab,
  data,
  missionIntent,
  catalog,
  setCatalog,
  createCatalogEntry,
  onResolveMissionRelation,
  onDirectSave,
  initialEditingCopyId,
  initialSnapshot,
}: GameDraftController &
  Pick<GameEditorProps, "data" | "missionIntent"> & {
    catalog: CreationCatalog;
    setCatalog: Dispatch<SetStateAction<CreationCatalog>>;
    createCatalogEntry: CreateCatalogEntry;
    onResolveMissionRelation: (
      activity: Activity,
      missionId: string,
      relation: SavedMissionRelation
    ) => boolean;
    onDirectSave?: (activity: Activity) => boolean;
    initialEditingCopyId: string | null;
    initialSnapshot?: Pick<Activity, "copies" | "playthroughs">;
  }) {
  const [editingCopyId, setEditingCopyId] = useState<string | null>(initialEditingCopyId);
  const [copyEditSnapshot, setCopyEditSnapshot] = useState<
    Pick<Activity, "copies" | "playthroughs"> | undefined
  >(initialSnapshot);
  const [catalogSnapshot, setCatalogSnapshot] = useState<CreationCatalog | undefined>(
    initialEditingCopyId ? catalog : undefined
  );
  const [showQuickOptions, setShowQuickOptions] = useState(false);
  const [sessionPresets, setSessionPresets] = useState<QuickVariantPreset[]>([]);
  const missionCopyIds = useMemo(
    () =>
      new Set(
        data.missions.filter(mission => mission.gameId === draft.id).map(mission => mission.copyId)
      ),
    [data.missions, draft.id]
  );
  const quickPresets = useMemo(
    () =>
      selectQuickCopyPresets(data, sessionPresets).filter(
        preset =>
          resolveCopyPlatform(data.catalogs.platforms, preset.platformId, preset.library)?.active
      ),
    [data, sessionPresets]
  );
  const existingQuickKeys = useMemo(
    () => selectExistingQuickCopyKeys({ copies: draft.copies }),
    [draft.copies]
  );
  const copyPlatforms = useMemo(
    () =>
      data.catalogs.platforms.filter(
        platform => platform.active || draft.copies.some(copy => copy.platformId === platform.id)
      ),
    [data.catalogs.platforms, draft.copies]
  );

  function nextCopyId() {
    return nextGeneratedId("C", [
      ...data.games.flatMap(item => item.copies.map(copy => copy.id)),
      ...draft.copies.map(item => item.id),
    ]);
  }

  function beginCopy(copy: ActivityVariant) {
    setCatalogSnapshot(catalog);
    setCopyEditSnapshot(
      structuredClone({ copies: draft.copies, playthroughs: draft.playthroughs })
    );
    setDraft(current => ({ ...current, copies: [copy, ...current.copies] }));
    setEditingCopyId(copy.id);
    setTab("copies");
  }

  function addBlankCopy() {
    beginCopy(createBlankCopy(data, nextCopyId()));
  }

  function addCopyFromPreset(preset: QuickVariantPreset) {
    const channel = resolveCopyPlatform(data.catalogs.platforms, preset.platformId, preset.library);
    const allowed = new Set(compatibleResourceIds(data, channel?.id));
    const deviceIds = preset.deviceIds.filter(id => allowed.has(id));
    const copy = createGameCopyFromPreset(
      { ...preset, platformId: channel?.id, library: channel?.name ?? preset.library, deviceIds },
      nextCopyId(),
      getSlotLabel(data, "flexible")
    );
    const prepared = { ...copy, deviceIds, device: deviceLabel(data, deviceIds) };
    // A preset with changed compatibility must be reviewed, not silently accepted.
    if (
      deviceIds.length !== preset.deviceIds.length ||
      !copy.platformId ||
      (copy.ownership && !catalog.accessMethods.includes(copy.ownership))
    ) {
      beginCopy(prepared);
    } else {
      setDraft(current => ({ ...current, copies: [...current.copies, prepared] }));
    }
    setSessionPresets(current => [preset, ...current.filter(item => item.key !== preset.key)]);
    setShowQuickOptions(false);
  }

  function updateCopy(copyId: string, patch: Partial<ActivityVariant>) {
    setDraft(current => ({
      ...current,
      copies: current.copies.map(copy => (copy.id === copyId ? { ...copy, ...patch } : copy)),
      playthroughs: current.playthroughs.map(playthrough => {
        if (
          playthrough.copyId !== copyId ||
          playthrough.finishedAt ||
          ["Terminado", "Completado", "Abandonado"].includes(playthrough.status)
        )
          return playthrough;
        const updatedCopy = current.copies.find(copy => copy.id === copyId);
        return {
          ...playthrough,
          platform: patch.library ?? updatedCopy?.library ?? playthrough.platform,
        };
      }),
    }));
  }

  function updateCopyPlatform(copyId: string, platformId: string) {
    const platform = catalog.channels.find(item => item.id === platformId);
    const copy = draft.copies.find(item => item.id === copyId);
    const allowed = new Set(compatibleResourceIds(data, platform?.id));
    const deviceIds = copyDeviceIds(data, copy).filter(id => allowed.has(id));
    updateCopy(copyId, { platformId: platform?.id, library: platform?.name ?? "" });
    updateCopyDevices(copyId, deviceIds);
  }

  function addCopyPlatform(copyId: string, name: string) {
    const result = createCatalogEntry(catalog, "channel", name);
    setCatalog(result.catalog);
    const allowed = new Set(
      compatibleResourceIds(withCreationCatalog(data, result.catalog), result.id)
    );
    const copy = draft.copies.find(item => item.id === copyId);
    const deviceIds = copyDeviceIds(data, copy).filter(id => allowed.has(id));
    updateCopy(copyId, { platformId: result.id, library: result.name });
    updateCopyDevices(copyId, deviceIds);
  }

  function addCopyMethod(copyId: string, name: string) {
    const result = createCatalogEntry(catalog, "accessMethod", name);
    setCatalog(result.catalog);
    updateCopy(copyId, { ownership: result.name });
  }

  function addCopyResource(copyId: string, name: string) {
    const copy = draft.copies.find(item => item.id === copyId);
    const result = createCatalogEntry(catalog, "resource", name, copy?.platformId);
    setCatalog(result.catalog);
    const deviceIds = [...new Set([...copyDeviceIds(data, copy), result.id])];
    updateCopyDevices(copyId, deviceIds, withCreationCatalog(data, result.catalog));
  }

  function updateCopyDevices(copyId: string, deviceIds: string[], selectedData = data) {
    updateCopy(copyId, { deviceIds, device: deviceLabel(selectedData, deviceIds) });
    setDraft(current => ({
      ...current,
      playthroughs: current.playthroughs.map(playthrough => {
        if (
          playthrough.copyId !== copyId ||
          playthrough.finishedAt ||
          ["Terminado", "Completado", "Abandonado"].includes(playthrough.status) ||
          !playthrough.deviceId ||
          deviceIds.includes(playthrough.deviceId)
        )
          return playthrough;
        return { ...playthrough, deviceId: undefined, device: UNKNOWN_GAME_RELATION };
      }),
    }));
  }

  function beginCopyEdit(copyId: string) {
    setCatalogSnapshot(catalog);
    setCopyEditSnapshot(
      structuredClone({ copies: draft.copies, playthroughs: draft.playthroughs })
    );
    setEditingCopyId(copyId);
  }

  function saveCopyEdit() {
    const copy = draft.copies.find(item => item.id === editingCopyId);
    if (!copy || (!copy.platformId && !copy.ownership.trim())) return;
    if (missionIntent?.kind === "copy" && editingCopyId) {
      if (
        !onResolveMissionRelation(draft, missionIntent.mission.id, {
          kind: "copy",
          id: editingCopyId,
        })
      )
        return;
    } else if (onDirectSave && !onDirectSave(draft)) return;
    setCatalogSnapshot(undefined);
    setCopyEditSnapshot(undefined);
    setEditingCopyId(null);
  }

  function discardCopyEdit() {
    if (catalogSnapshot) setCatalog(catalogSnapshot);
    setCatalogSnapshot(undefined);
    if (copyEditSnapshot) {
      setDraft(current => ({ ...current, ...structuredClone(copyEditSnapshot) }));
    }
    setCopyEditSnapshot(undefined);
    setEditingCopyId(null);
  }

  function duplicateCopy(copyId: string) {
    const source = draft.copies.find(item => item.id === copyId);
    if (source) beginCopy({ ...structuredClone(source), id: nextCopyId(), status: "Disponible" });
  }
  function moveCopy(copyId: string, direction: -1 | 1) {
    const index = draft.copies.findIndex(item => item.id === copyId);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= draft.copies.length) return;
    const copies = [...draft.copies];
    [copies[index], copies[target]] = [copies[target], copies[index]];
    setDraft(current => ({ ...current, copies }));
  }
  function removeCopy(copyId: string) {
    setDraft(current => ({
      ...current,
      copies: current.copies.filter(copy => copy.id !== copyId),
      playthroughs: current.playthroughs.map(playthrough =>
        playthrough.copyId === copyId ? { ...playthrough, copyId: undefined } : playthrough
      ),
    }));
    setCopyEditSnapshot(undefined);
    setEditingCopyId(current => (current === copyId ? null : current));
  }

  return {
    editingCopyId,
    beginCopyEdit,
    saveCopyEdit,
    discardCopyEdit,
    showQuickOptions,
    setShowQuickOptions,
    missionCopyIds,
    quickPresets,
    existingQuickKeys,
    copyPlatforms,
    addBlankCopy,
    addCopyFromPreset,
    updateCopy,
    updateCopyPlatform,
    addCopyPlatform,
    addCopyMethod,
    addCopyResource,
    updateCopyDevices,
    removeCopy,
    duplicateCopy,
    moveCopy,
  };
}
