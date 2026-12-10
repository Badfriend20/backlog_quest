import { Button, Icon } from "../../../shared/ui";
import type { QuestData, Channel, OwnershipDisplayRules } from "../../../shared/kernel/quest";
import type { BacklogStorage } from "../../backlog";
import { SettingsIndex } from "./SettingsIndex";
import { UpdateSettingsSection } from "./UpdateSettingsSection";
import { SETTINGS_OPTIONS } from "../domain/settingsSearch";
import { ThemeSettings } from "./ThemeSettings";
import { WorkspaceSettings } from "./WorkspaceSettings";
import { PeriodGoalSettings } from "./PeriodGoalSettings";
import { RecoverySettings } from "./RecoverySettings";
import { SlotSettingsSection } from "./SlotSettingsSection";
import { QueueSettingsSection } from "./QueueSettingsSection";
import { CalendarSettingsSection } from "./CalendarSettingsSection";
import { InterfaceSettingsSection } from "./InterfaceSettingsSection";
import { PortabilitySettingsSection } from "./PortabilitySettingsSection";
import { StorageSettingsSection } from "./StorageSettingsSection";
import { DangerSettingsSection } from "./DangerSettingsSection";
import type { SettingsChangeHandler } from "./settingsTypes";
import { OwnershipSettingsSection } from "./OwnershipSettingsSection";
import { SettingsScope } from "./SettingsStyles";
import { PlatformSettingsSection } from "./PlatformSettingsSection";
import { VocabularySettingsSection } from "./VocabularySettingsSection";
import { ExampleDataSettingsSection } from "./ExampleDataSettingsSection";

interface SettingsViewProps {
  section?: string;
  onOpenSection(id: string): void;
  onCloseSection(): void;
  data: QuestData;
  onChange: SettingsChangeHandler;
  onCopyPlatformsChange: (platforms: Channel[]) => void;
  onOwnershipCatalogChange: (ownership: string[], rules: OwnershipDisplayRules) => void;
  onReplaceData: (data: QuestData) => boolean | void;
  demoActive: boolean;
  onStartDemo: (data: QuestData) => void;
  onRestoreDemo: () => void;
  onKeepDemo: () => void;
  onReset: () => void;
  storage: BacklogStorage;
}

export function SettingsView(props: SettingsViewProps) {
  const {
    data,
    onChange,
    onCopyPlatformsChange,
    onOwnershipCatalogChange,
    onReplaceData,
    demoActive,
    onStartDemo,
    onRestoreDemo,
    onKeepDemo,
    onReset,
    storage,
    section,
    onOpenSection,
    onCloseSection,
  } = props;
  const option = SETTINGS_OPTIONS.find(item => item.id === section);
  if (!option) {
    return (
      <SettingsScope>
        <SettingsIndex onNavigate={onOpenSection} />
      </SettingsScope>
    );
  }

  const panels = {
    themes: <ThemeSettings preferences={data.preferences} onChange={onChange} />,
    vocabulary: <VocabularySettingsSection data={data} onChange={onChange} />,
    slots: <SlotSettingsSection data={data} onChange={onChange} />,
    ownership: <OwnershipSettingsSection data={data} onChange={onOwnershipCatalogChange} />,
    channels: <PlatformSettingsSection data={data} onChange={onCopyPlatformsChange} />,
    queue: <QueueSettingsSection data={data} onChange={onChange} />,
    goals: <PeriodGoalSettings data={data} onChange={onChange} />,
    calendar: <CalendarSettingsSection data={data} onChange={onChange} />,
    interface: <InterfaceSettingsSection data={data} onChange={onChange} />,
    examples: (
      <ExampleDataSettingsSection
        storage={storage}
        demoActive={demoActive}
        onStartDemo={onStartDemo}
        onRestoreDemo={onRestoreDemo}
        onKeepDemo={onKeepDemo}
      />
    ),
    portability: (
      <PortabilitySettingsSection data={data} storage={storage} onReplaceData={onReplaceData} />
    ),
    workspaces: <WorkspaceSettings data={data} storage={storage} demoActive={demoActive} />,
    storage: <StorageSettingsSection data={data} />,
    recovery: <RecoverySettings data={data} storage={storage} onReplaceData={onReplaceData} />,
    danger: <DangerSettingsSection onReset={onReset} />,
    updates: <UpdateSettingsSection />,
  };
  return (
    <SettingsScope>
      <div className="settings-detail">
        <Button variant="text" onClick={onCloseSection}>
          <Icon name="left" size={16} /> Volver a configuración
        </Button>
        <div key={option.id} id={"settings-" + option.id} className="settings-detail-panel">
          {panels[option.id]}
        </div>
      </div>
    </SettingsScope>
  );
}
