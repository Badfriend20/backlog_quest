import type { QueueDeviceEdit } from "../../../shared/kernel/queueDevices";
import type { ExecutionContext } from "../../../shared/kernel/journeyModel";
import type {
  AppPreferences,
  AppView,
  QuestData,
  Channel,
  OwnershipDisplayRules,
  Resource,
  QueueFilters,
  RotationWeights,
} from "../../../shared/kernel/quest";
import type { CalendarChange } from "../../../shared/kernel/calendarOverrides";
import { DashboardView } from "../../dashboard";
import { PlatformsView } from "../../devices";
import { HistoryView } from "../../history";
import { LibraryView } from "../../games";
import type { MissionActions } from "../../missions";
import { QueueView, type QueueMode, type RecommendationMoveTarget } from "../../queue";
import { ScheduleView } from "../../schedule";
import { SettingsView } from "../../settings";
import type { ActivityBulkPatch } from "../../../shared/kernel/activityTools";
import type { BacklogStorage } from "../application/ports";

interface BacklogViewProps {
  view: AppView;
  queueMode: QueueMode;
  onQueueModeChange(mode: QueueMode): void;
  onSetPinned(gameId: string, pinned: boolean): string | undefined;
  onGroupPriority(ids: string[], priority: string): string | undefined;
  onAssignDevices(edits: QueueDeviceEdit[]): string | undefined;
  libraryLayout: "grid" | "list";
  librarySelectionRequest: number;
  settingsSection?: string;
  onOpenSettingsSection(id: string): void;
  onCloseSettingsSection(): void;
  planDate: string;
  onPlanDateChange(date: string): void;
  data: QuestData;
  storage: BacklogStorage;
  onOpenView(view: AppView): void;
  onOpenCollection(filter: { channel?: string; resource?: string }): void;
  onSelectGame(id: string): void;
  onCreateGame(): void;
  onBulkEdit(ids: string[], patch: ActivityBulkPatch): void;
  onEditMission(id: string): void;
  onActivate(gameId: string, context?: ExecutionContext): void;
  onMove(id: string, direction: -1 | 1): void;
  onMovePosition(id: string, position: number): void;
  onGroupMove(ids: string[], target: "start" | "end"): void;
  onQueueFiltersChange(filters: QueueFilters): void;
  onCalendarChange(change: CalendarChange): string | undefined;
  onRemoveCalendarChange(id: string): string | undefined;
  onMoveRecommendation(id: string, target: RecommendationMoveTarget): void;
  onPreferencesChange(patch: Partial<AppPreferences>, message: string): void;
  onResourcePriorityChange(id: string, priority: string): void;
  onPlatformsChange(platforms: Resource[], channels?: Channel[]): void;
  onCopyPlatformsChange(platforms: Channel[]): void;
  onOwnershipCatalogChange(ownership: string[], rules: OwnershipDisplayRules): void;
  onReplaceData(data: QuestData): boolean | void;
  demoActive: boolean;
  onStartDemo(data: QuestData): void;
  onRestoreDemo(): void;
  onKeepDemo(): void;
  onReset(): void;
  missionActions: MissionActions;
}

export function BacklogView(props: BacklogViewProps) {
  const { view, data } = props;
  switch (view) {
    case "queue":
      return (
        <QueueView
          mode={props.queueMode}
          onModeChange={props.onQueueModeChange}
          onAssignDevices={props.onAssignDevices}
          onGroupPriority={props.onGroupPriority}
          onSetPinned={props.onSetPinned}
          data={data}
          onActivate={props.onActivate}
          onMove={props.onMove}
          onMovePosition={props.onMovePosition}
          onMoveRecommendation={props.onMoveRecommendation}
          onGroupMove={props.onGroupMove}
          onFiltersChange={props.onQueueFiltersChange}
          onWeightsChange={(rotationWeights: RotationWeights) =>
            props.onPreferencesChange({ rotationWeights }, "Pesos de rotación guardados.")
          }
          onChangePriority={props.missionActions.onChangePriority}
        />
      );
    case "library":
      return (
        <LibraryView
          data={data}
          onSelectGame={props.onSelectGame}
          onCreateGame={props.onCreateGame}
          onBulkEdit={props.onBulkEdit}
          layout={props.libraryLayout}
          selectionRequest={props.librarySelectionRequest}
          onActivate={props.onActivate}
          onChangePriority={props.missionActions.onChangePriority}
        />
      );
    case "schedule":
      return (
        <ScheduleView
          data={data}
          onCalendarChange={props.onCalendarChange}
          onRemoveCalendarChange={props.onRemoveCalendarChange}
          selectedDate={props.planDate}
          onDateChange={props.onPlanDateChange}
          onEditMission={props.onEditMission}
          onOpenMissions={() => props.onOpenView("dashboard")}
        />
      );
    case "history":
      return <HistoryView data={data} onSelectGame={props.onSelectGame} />;
    case "platforms":
      return (
        <PlatformsView
          data={data}
          onOpenCollection={props.onOpenCollection}
          onSelectGame={props.onSelectGame}
          onEditMission={props.onEditMission}
          onPlatformsChange={props.onPlatformsChange}
          onResourcePriorityChange={props.onResourcePriorityChange}
          onCopyPlatformsChange={props.onCopyPlatformsChange}
        />
      );
    case "settings":
      return (
        <SettingsView
          section={props.settingsSection}
          onOpenSection={props.onOpenSettingsSection}
          onCloseSection={props.onCloseSettingsSection}
          data={data}
          storage={props.storage}
          onChange={props.onPreferencesChange}
          onCopyPlatformsChange={props.onCopyPlatformsChange}
          onOwnershipCatalogChange={props.onOwnershipCatalogChange}
          onReplaceData={props.onReplaceData}
          demoActive={props.demoActive}
          onStartDemo={props.onStartDemo}
          onRestoreDemo={props.onRestoreDemo}
          onKeepDemo={props.onKeepDemo}
          onReset={props.onReset}
        />
      );
    default:
      return (
        <DashboardView
          data={data}
          onOpenView={props.onOpenView}
          onActivate={props.onActivate}
          onMoveRecommendation={props.onMoveRecommendation}
          {...props.missionActions}
        />
      );
  }
}
