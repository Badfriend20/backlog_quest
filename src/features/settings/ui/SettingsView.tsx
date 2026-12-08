import { useSessionViewState } from "../../../shared/ui";
import { useState } from "react";
import { Button } from "../../../shared/ui";
import type { QuestData, Channel, OwnershipDisplayRules } from "../../../shared/kernel/quest";
import type { BacklogStorage } from "../../backlog";
import { SettingsSearch } from "./SettingsSearch";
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
import { SettingsGrid, SettingsScope } from "./SettingsStyles";
import { PlatformSettingsSection } from "./PlatformSettingsSection";
import { VocabularySettingsSection } from "./VocabularySettingsSection";
import { ExampleDataSettingsSection } from "./ExampleDataSettingsSection";

interface SettingsViewProps {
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
  } = props;
  const [section, setSection] = useSessionViewState("settings:section", "all");
  const [updateStatus, setUpdateStatus] = useState("");
  async function checkUpdate() {
    try {
      const registration = await navigator.serviceWorker?.getRegistration();
      if (!registration) {
        setUpdateStatus("No hay un servicio de actualización registrado.");
        return;
      }
      await registration.update();
      setUpdateStatus(
        registration.waiting
          ? "Actualización lista. Utiliza el aviso de actualización."
          : "Comprobación realizada. Si hay una nueva versión aparecerá el aviso."
      );
    } catch {
      setUpdateStatus("No se pudo comprobar la actualización. Revisa tu conexión.");
    }
  }
  const categories = [
    { id: "appearance", label: "Apariencia" },
    { id: "catalogs", label: "Catálogos y vocabulario" },
    { id: "plan", label: "Planificación y lista" },
    { id: "interface", label: "Interfaz" },
    { id: "data", label: "Datos y respaldos" },
  ];
  const visible = (category: string) => section === "all" || section === category;
  return (
    <SettingsScope>
      <SettingsSearch
        onNavigate={(category, id) => {
          setSection(category);
          window.requestAnimationFrame(() =>
            document
              .getElementById("settings-" + id)
              ?.firstElementChild?.scrollIntoView({ block: "start" })
          );
        }}
      />
      <div className="settings-categories" aria-label="Categorías de configuración">
        <Button variant={section === "all" ? "primary" : "ghost"} onClick={() => setSection("all")}>
          Todas
        </Button>
        {categories.map(category => (
          <Button
            key={category.id}
            variant={section === category.id ? "primary" : "ghost"}
            onClick={() => setSection(category.id)}
          >
            {category.label}
          </Button>
        ))}
      </div>
      <SettingsGrid>
        {visible("appearance") && (
          <div id="settings-themes" style={{ display: "contents" }}>
            <ThemeSettings preferences={data.preferences} onChange={onChange} />
          </div>
        )}
        {visible("catalogs") && (
          <div id="settings-vocabulary" style={{ display: "contents" }}>
            <VocabularySettingsSection data={data} onChange={onChange} />
          </div>
        )}
        {visible("plan") && (
          <div id="settings-slots" style={{ display: "contents" }}>
            <SlotSettingsSection data={data} onChange={onChange} />
          </div>
        )}
        {visible("catalogs") && (
          <div id="settings-ownership" style={{ display: "contents" }}>
            <OwnershipSettingsSection data={data} onChange={onOwnershipCatalogChange} />
          </div>
        )}
        {visible("catalogs") && (
          <div id="settings-channels" style={{ display: "contents" }}>
            <PlatformSettingsSection data={data} onChange={onCopyPlatformsChange} />
          </div>
        )}
        {visible("plan") && (
          <div id="settings-queue" style={{ display: "contents" }}>
            <QueueSettingsSection data={data} onChange={onChange} />
          </div>
        )}
        {visible("plan") && (
          <div id="settings-goals" style={{ display: "contents" }}>
            <PeriodGoalSettings data={data} onChange={onChange} />
          </div>
        )}
        {visible("plan") && (
          <div id="settings-calendar" style={{ display: "contents" }}>
            <CalendarSettingsSection data={data} onChange={onChange} />
          </div>
        )}
        {visible("interface") && (
          <div id="settings-interface" style={{ display: "contents" }}>
            <InterfaceSettingsSection data={data} onChange={onChange} />
          </div>
        )}
        {visible("data") && (
          <div id="settings-examples" style={{ display: "contents" }}>
            <ExampleDataSettingsSection
              storage={storage}
              demoActive={demoActive}
              onStartDemo={onStartDemo}
              onRestoreDemo={onRestoreDemo}
              onKeepDemo={onKeepDemo}
            />
          </div>
        )}
        {visible("data") && (
          <div id="settings-portability" style={{ display: "contents" }}>
            <PortabilitySettingsSection
              data={data}
              storage={storage}
              onReplaceData={onReplaceData}
            />
          </div>
        )}
        {visible("data") && (
          <div id="settings-workspaces" style={{ display: "contents" }}>
            <WorkspaceSettings data={data} storage={storage} demoActive={demoActive} />
          </div>
        )}
        {visible("data") && (
          <div id="settings-storage" style={{ display: "contents" }}>
            <StorageSettingsSection data={data} />
          </div>
        )}
        {visible("data") && (
          <div id="settings-recovery" style={{ display: "contents" }}>
            <RecoverySettings data={data} storage={storage} onReplaceData={onReplaceData} />
          </div>
        )}
        {visible("data") && (
          <div id="settings-danger" style={{ display: "contents" }}>
            <DangerSettingsSection onReset={onReset} />
          </div>
        )}
        {visible("interface") && (
          <div id="settings-updates" style={{ display: "contents" }}>
            <section className="update-settings">
              <h2>Actualizaciones</h2>
              <Button onClick={() => void checkUpdate()}>Buscar actualizaciones</Button>
              <output>{updateStatus}</output>
            </section>
          </div>
        )}
      </SettingsGrid>
    </SettingsScope>
  );
}
