import { useState } from "react";
import { Button } from "../../../shared/ui";
import type { QuestData, Channel, OwnershipDisplayRules } from "../../../shared/kernel/quest";
import type { BacklogStorage } from "../../backlog";
import { ThemeSettings } from "./ThemeSettings";
import { WorkspaceSettings } from "./WorkspaceSettings";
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
  const [section, setSection] = useState("all");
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
  return (
    <SettingsScope>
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
        {(section === "all" || section === "appearance") && (
          <ThemeSettings preferences={data.preferences} onChange={onChange} />
        )}
        {(section === "all" || section === "catalogs") && (
          <VocabularySettingsSection data={data} onChange={onChange} />
        )}
        {(section === "all" || section === "plan") && (
          <SlotSettingsSection data={data} onChange={onChange} />
        )}
        {(section === "all" || section === "catalogs") && (
          <OwnershipSettingsSection data={data} onChange={onOwnershipCatalogChange} />
        )}
        {(section === "all" || section === "catalogs") && (
          <PlatformSettingsSection data={data} onChange={onCopyPlatformsChange} />
        )}
        {(section === "all" || section === "plan") && (
          <QueueSettingsSection data={data} onChange={onChange} />
        )}
        {(section === "all" || section === "plan") && (
          <CalendarSettingsSection data={data} onChange={onChange} />
        )}
        {(section === "all" || section === "interface") && (
          <InterfaceSettingsSection data={data} onChange={onChange} />
        )}
        {(section === "all" || section === "data") && (
          <ExampleDataSettingsSection
            storage={storage}
            demoActive={demoActive}
            onStartDemo={onStartDemo}
            onRestoreDemo={onRestoreDemo}
            onKeepDemo={onKeepDemo}
          />
        )}
        {(section === "all" || section === "data") && (
          <PortabilitySettingsSection data={data} storage={storage} onReplaceData={onReplaceData} />
        )}
        {(section === "all" || section === "data") && (
          <WorkspaceSettings data={data} storage={storage} demoActive={demoActive} />
        )}
        {(section === "all" || section === "data") && <StorageSettingsSection data={data} />}
        {(section === "all" || section === "data") && <RecoverySettings data={data} storage={storage} onReplaceData={onReplaceData}/> }
        {(section === "all" || section === "data") && <DangerSettingsSection onReset={onReset} />}
        {(section === "all" || section === "interface") && (
          <section className="update-settings">
            <h2>Actualizaciones</h2>
            <Button onClick={() => void checkUpdate()}>Buscar actualizaciones</Button>
            <output>{updateStatus}</output>
          </section>
        )}
      </SettingsGrid>
    </SettingsScope>
  );
}
