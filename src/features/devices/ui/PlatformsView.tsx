import { useSessionViewState } from "../../../shared/ui";
import { useState } from "react";
import type { Channel, QuestData, Resource } from "../../../shared/kernel/quest";
import { Button, Eyebrow } from "../../../shared/ui";
import { createDevice } from "../domain/deviceCatalog";
import { ChannelCards } from "./ChannelCards";
import { DeviceCard } from "./DeviceCard";
import { CompatibilityMatrix } from "./CompatibilityMatrix";
import { DeviceEditorModal } from "./DeviceEditorModal";
import { DevicesScope } from "./DevicesStyles";
import { capitalizeTerm, useVocabulary } from "../../../shared/vocabulary";

interface PlatformsViewProps {
  data: QuestData;
  onSelectGame(id: string): void;
  onEditMission(id: string): void;
  onResourcePriorityChange(id: string, priority: string): void;
  onPlatformsChange(platforms: Resource[], channels?: Channel[]): void;
  onCopyPlatformsChange(platforms: Channel[]): void;
  onOpenCollection?(filter: { channel?: string; resource?: string }): void;
}

export function PlatformsView({
  data,
  onSelectGame,
  onEditMission,
  onPlatformsChange,
  onResourcePriorityChange,
  onCopyPlatformsChange,
  onOpenCollection,
}: PlatformsViewProps) {
  const terms = useVocabulary();
  const [selectedDevice, setSelectedDevice] = useState<Resource>();
  const [isCreating, setIsCreating] = useState(false);
  const [query, setQuery] = useSessionViewState("devices:query", "");
  const [activeOnly, setActiveOnly] = useSessionViewState("devices:activeOnly", false);

  function openEditor(device: Resource, creating = false) {
    setSelectedDevice(device);
    setIsCreating(creating);
  }

  return (
    <DevicesScope>
      <div className="device-view-heading">
        <div>
          <Eyebrow>CATÁLOGO DE {terms.resources.toUpperCase()}</Eyebrow>
          <p>
            Cambia la prioridad de uso desde cada tarjeta para ajustar las recomendaciones sin
            desactivar el {terms.resource}.
          </p>
        </div>
        <Button variant="primary" onClick={() => openEditor(createDevice(data.platforms), true)}>
          + {capitalizeTerm(terms.resource)}
        </Button>
      </div>

      <label>
        Buscar {terms.resources} y {terms.channels}
        <input value={query} onChange={event => setQuery(event.target.value)} />
      </label>
      <label>
        <input
          type="checkbox"
          checked={activeOnly}
          onChange={e => setActiveOnly(e.target.checked)}
        />
        Solo activos
      </label>
      <ChannelCards
        data={data}
        query={query}
        activeOnly={activeOnly}
        onOpenCollection={onOpenCollection}
      />
      <h2>{capitalizeTerm(terms.resources)}</h2>
      <CompatibilityMatrix data={data} onChange={onCopyPlatformsChange} />
      <div className="platform-grid">
        {data.platforms
          .filter(
            platform =>
              (!activeOnly || platform.active) &&
              platform.name.toLocaleLowerCase().includes(query.toLocaleLowerCase())
          )
          .map(platform => (
            <DeviceCard
              key={platform.id}
              data={data}
              device={platform}
              onEdit={() => openEditor(platform)}
              onChangePriority={priority => onResourcePriorityChange(platform.id, priority)}
              onSelectGame={onSelectGame}
              onEditMission={onEditMission}
              onOpenCollection={
                onOpenCollection ? () => onOpenCollection({ resource: platform.id }) : undefined
              }
            />
          ))}
      </div>

      {selectedDevice && (
        <DeviceEditorModal
          key={selectedDevice.id}
          data={data}
          device={selectedDevice}
          isNew={isCreating}
          onChange={onPlatformsChange}
          onCopyPlatformsChange={onCopyPlatformsChange}
          onClose={() => setSelectedDevice(undefined)}
        />
      )}
    </DevicesScope>
  );
}
