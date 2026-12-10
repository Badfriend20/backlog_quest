import { useState } from "react";
import { ThemeProvider } from "styled-components";
import type { AppView, QuestData, Activity } from "../../../shared/kernel/quest";
import { editActivities } from "../../../shared/kernel/activityTools";
import { findScheduleConflicts } from "../../../shared/kernel/schedule";
import { getThemeColors, themeStyle, useSystemTheme } from "../../settings";
import { VocabularyProvider } from "../../../shared/vocabulary";
import {
  GameEditor,
  useLibraryLayout,
  type GameEditorMissionIntent,
  type SavedMissionRelation,
} from "../../games";
import { useFontScale } from "./useFontScale";
import { useAppRoute } from "./useAppRoute";
import { phase5Actions } from "../application/phase5Actions";
import { AppActivityDetail } from "./AppActivityDetail";
import { AppToolbar } from "./AppToolbar";
import { CompletionModal, MissionEditor } from "../../missions";
import { recommendationMoveMessage, useQueueMode } from "../../queue";
import type { BacklogStorage } from "../application/ports";
import { moveRecommendation } from "../application/recommendationMovement";
import { useBacklogCommands } from "../application/useBacklogCommands";
import { createCatalogCommands } from "../application/catalogCommands";
import { createMissionActions } from "../application/missionActions";
import {
  appendGame,
  linkMissionRelation,
  removeCopy,
  removeGameContent,
  removePlaythrough,
  replaceGame,
} from "../application/backlogMutations";
import { BacklogView } from "./BacklogView";
import {
  activateMission,
  finishMission,
  moveQueueOneStep,
  moveQueueToPosition,
  updatePreferences,
} from "../domain/backlog";
import { AppNavigation } from "./AppNavigation";
import { BacklogScope } from "./BacklogStyles";
import { UndoToast } from "./UndoToast";

type MissionEditorState = { missionId: string | null; gameId: string | null } | null;

export function BacklogQuestApp({
  initialData,
  storage,
}: {
  initialData: QuestData;
  storage: BacklogStorage;
}) {
  const commands = useBacklogCommands(initialData, storage);
  const { data } = commands;
  const systemLight = useSystemTheme();
  useFontScale(data.preferences.fontScale);
  const [initialView] = useState<AppView>(data.preferences.activeView || "dashboard");
  const { route, setView, openDetail, closeDetail } = useAppRoute(
    initialView,
    storage.activeWorkspace?.() ?? "default"
  );
  const view = route.view;
  const [queueMode, setQueueMode] = useQueueMode();
  const [libraryLayout, setLibraryLayout] = useLibraryLayout();
  const [librarySelectionRequest, setLibrarySelectionRequest] = useState(0);
  const detail = data.games.find(game => game.id === route.gameId);
  const [selectedGameId, setSelectedGameId] = useState<string | null>(null);
  const [gameEditorIntent, setGameEditorIntent] = useState<GameEditorMissionIntent>();
  const [creatingGame, setCreatingGame] = useState(false);
  const [completionMissionId, setCompletionMissionId] = useState<string | null>(null);
  const [missionEditor, setMissionEditor] = useState<MissionEditorState>(null);
  const selectedGame = data.games.find(game => game.id === selectedGameId) ?? null;
  const completionMission =
    data.missions.find(mission => mission.id === completionMissionId) ?? null;
  const editingMission =
    data.missions.find(mission => mission.id === missionEditor?.missionId) ?? null;
  function changeView(nextView: AppView) {
    setView(nextView);
    commands.update(current => updatePreferences(current, { activeView: nextView }));
  }

  function updateGame(updated: Activity, closeEditor: boolean) {
    commands.commit(
      current => replaceGame(current, updated),
      "Actividad, modalidades y recorridos actualizados localmente."
    );
    if (closeEditor) {
      setSelectedGameId(null);
      setCreatingGame(false);
    }
  }

  function addGame(game: Activity, closeEditor: boolean) {
    commands.commit(
      current => appendGame(current, game),
      "Actividad agregada al catálogo y al final de la lista."
    );
    setCreatingGame(false);
    setSelectedGameId(closeEditor ? null : game.id);
  }

  const { updatePlatforms, updateCopyPlatforms, updateOwnershipCatalog } = createCatalogCommands(
    commands.commit
  );

  function openMissionRelation(missionId: string, kind: GameEditorMissionIntent["kind"]) {
    const mission = data.missions.find(item => item.id === missionId);
    const game = data.games.find(item => item.id === mission?.gameId);
    if (!mission || !game) return;
    if (kind === "playthrough" && (!game.copies.length || !game.contents.length)) {
      commands.notify("Agrega una modalidad y un contenido antes de crear un recorrido.");
      return;
    }
    setCreatingGame(false);
    setGameEditorIntent({ kind, mission });
    setSelectedGameId(game.id);
  }

  function openContentManager(gameId: string) {
    setMissionEditor(null);
    setCreatingGame(false);
    setGameEditorIntent(undefined);
    setSelectedGameId(gameId);
  }

  function manageMissionContents(missionId: string) {
    const gameId = data.missions.find(item => item.id === missionId)?.gameId;
    if (gameId) openContentManager(gameId);
  }

  function resolveMissionRelation(
    updatedGame: Activity,
    missionId: string,
    relation: SavedMissionRelation
  ) {
    commands.commit(
      current => linkMissionRelation(replaceGame(current, updatedGame), missionId, relation),
      relation.kind === "copy"
        ? "Modalidad agregada y vinculada a la misión."
        : "Recorrido agregado y vinculado a la misión."
    );
    setGameEditorIntent(undefined);
    setSelectedGameId(null);
  }

  const sharedActions = createMissionActions(data, commands.commit, {
    onEditGame: openDetail,
    onFinish: setCompletionMissionId,
    onEditMission: missionId => setMissionEditor({ missionId, gameId: null }),
    onAddCopyForMission: missionId => openMissionRelation(missionId, "copy"),
    onAddPlaythroughForMission: missionId => openMissionRelation(missionId, "playthrough"),
    onManageContentsForMission: manageMissionContents,
  });

  return (
    <ThemeProvider
      theme={getThemeColors(data.preferences.theme, data.preferences.customTheme, systemLight)}
    >
      <VocabularyProvider preferences={data.preferences}>
        <BacklogScope>
          <div
            className={`app-shell ${data.preferences.compactCards ? "compact-mode" : ""} ${data.preferences.motionPreference === "reduced" ? "reduce-motion" : ""}`}
            style={themeStyle(data.preferences.theme, data.preferences.customTheme, systemLight)}
          >
            <AppNavigation activeView={view} onNavigate={changeView} />

            <main className="main-content" id="main-content">
              {commands.storageError && (
                <p role="alert" className="storage-alert">
                  {commands.storageError} Los cambios actuales no están guardados.
                </p>
              )}
              <AppToolbar
                data={data}
                onSelect={openDetail}
                onNavigate={changeView}
                view={view}
                queueMode={queueMode}
                onQueueModeChange={setQueueMode}
                libraryLayout={libraryLayout}
                onLibraryLayoutChange={setLibraryLayout}
                onStartLibrarySelection={
                  detail ? undefined : () => setLibrarySelectionRequest(value => value + 1)
                }
                workspaceName={
                  storage.workspaces?.().find(item => item.id === storage.activeWorkspace?.())?.name
                }
                onExport={commands.exportData}
                onPreferencesChange={(patch, message) =>
                  commands.commit(current => updatePreferences(current, patch), message, false)
                }
                onCreateGame={() => setCreatingGame(true)}
              />
              {detail && (
                <AppActivityDetail
                  key={detail.id}
                  game={detail}
                  commands={commands}
                  onBack={closeDetail}
                  onEdit={() => setSelectedGameId(detail.id)}
                  onActivate={() => setMissionEditor({ missionId: null, gameId: detail.id })}
                />
              )}
              <div hidden={Boolean(detail)}>
                <BacklogView
                  view={view}
                  queueMode={queueMode}
                  libraryLayout={libraryLayout}
                  librarySelectionRequest={librarySelectionRequest}
                  data={data}
                  storage={storage}
                  onOpenView={changeView}
                  onSelectGame={openDetail}
                  onCreateGame={() => setCreatingGame(true)}
                  onBulkEdit={(ids, patch) =>
                    commands.commit(
                      current => editActivities(current, ids, patch),
                      "Selección actualizada."
                    )
                  }
                  onEditMission={missionId => setMissionEditor({ missionId, gameId: null })}
                  onActivate={gameId => setMissionEditor({ missionId: null, gameId })}
                  onMove={(id, direction) =>
                    commands.commit(
                      current => moveQueueOneStep(current, id, direction),
                      "Posición de lista actualizada."
                    )
                  }
                  onMovePosition={(id, position) =>
                    commands.commit(
                      current => moveQueueToPosition(current, id, position),
                      "Posición de lista actualizada."
                    )
                  }
                  {...phase5Actions(commands, changeView)}
                  onMoveRecommendation={(id, target) =>
                    commands.commit(
                      current => moveRecommendation(current, id, target),
                      recommendationMoveMessage(target)
                    )
                  }
                  onPreferencesChange={(patch, message) =>
                    commands.commit(current => updatePreferences(current, patch), message, false)
                  }
                  onPlatformsChange={updatePlatforms}
                  onCopyPlatformsChange={updateCopyPlatforms}
                  onOwnershipCatalogChange={updateOwnershipCatalog}
                  onReplaceData={imported => {
                    const saved = commands.replace(imported);
                    if (saved) setView(imported.preferences.activeView || "dashboard");
                    return saved;
                  }}
                  demoActive={commands.demoActive}
                  onStartDemo={example => {
                    const demo = commands.startDemo(example);
                    setView(demo.preferences.activeView || "dashboard");
                  }}
                  onRestoreDemo={() => {
                    const restored = commands.restoreDemo();
                    if (restored) setView(restored.preferences.activeView || "dashboard");
                  }}
                  onKeepDemo={commands.keepDemo}
                  onReset={() => {
                    if (commands.reset()) setView("dashboard");
                  }}
                  missionActions={sharedActions}
                />
              </div>
            </main>

            {(selectedGame || creatingGame) && (
              <GameEditor
                game={selectedGame}
                data={data}
                missionIntent={gameEditorIntent}
                onPreferencesChange={(patch, message) =>
                  commands.commit(current => updatePreferences(current, patch), message, false)
                }
                onClose={() => {
                  setSelectedGameId(null);
                  setCreatingGame(false);
                  setGameEditorIntent(undefined);
                }}
                onSave={selectedGame ? updateGame : addGame}
                onCopyPlatformsChange={updateCopyPlatforms}
                onResolveMissionRelation={resolveMissionRelation}
                onRemoveContent={(gameId, contentId) =>
                  commands.commit(
                    current => removeGameContent(current, gameId, contentId),
                    "Contenido eliminado; misiones y recorridos conservaron su descripción histórica."
                  )
                }
                onRemoveCopy={(gameId, copyId) =>
                  commands.commit(
                    current => removeCopy(current, gameId, copyId),
                    "Modalidad eliminada; las misiones y recorridos vinculados permanecen desacoplados."
                  )
                }
                onRemovePlaythrough={(gameId, playthroughId) =>
                  commands.commit(
                    current => removePlaythrough(current, gameId, playthroughId),
                    "Recorrido eliminado; las misiones vinculadas permanecen sin recorrido."
                  )
                }
              />
            )}
            {completionMission && (
              <CompletionModal
                data={data}
                mission={completionMission}
                onClose={() => setCompletionMissionId(null)}
                onComplete={form => {
                  commands.commit(
                    current => finishMission(current, completionMission.id, form),
                    `${data.games.find(game => game.id === completionMission.gameId)?.title ?? "La misión"} fue cerrada y la lista se reorganizó.`
                  );
                  setCompletionMissionId(null);
                  if (data.preferences.autoSuggestNext) changeView("queue");
                }}
              />
            )}
            {missionEditor && (
              <MissionEditor
                data={data}
                mission={editingMission}
                initialGameId={missionEditor.gameId}
                onClose={() => setMissionEditor(null)}
                onManageContents={openContentManager}
                onPreferencesChange={(patch, message) =>
                  commands.commit(current => updatePreferences(current, patch), message, false)
                }
                onSave={form => {
                  const conflicts = findScheduleConflicts(data, form.sessions, editingMission?.id);
                  if (conflicts.length && !form.replaceOccupied) return;
                  commands.commit(
                    current => activateMission(current, form, editingMission?.id ?? null),
                    editingMission
                      ? "Misión actualizada."
                      : "Nueva misión activada y calendario regenerado."
                  );
                  setMissionEditor(null);
                }}
              />
            )}

            {commands.notification && (
              <UndoToast
                message={commands.notification.message}
                canUndo={commands.notification.undo && commands.canUndo}
                onUndo={commands.undo}
                onDismiss={commands.dismissNotification}
              />
            )}
          </div>
        </BacklogScope>
      </VocabularyProvider>
    </ThemeProvider>
  );
}
