import { useState } from "react";
import type { QuestData, Resource } from "../../../shared/kernel/quest";
import { lastCatalogUse, visibleCatalogGames } from "../domain/catalogUsage";
import {
  activeMissions,
  copyDeviceIds,
  normalize,
  formatDate,
} from "../../../shared/kernel/questSelectors";
import {
  Button,
  CardSurface,
  CardTopline,
  PrioritySelectChip,
  StatusChip,
  EntityThumbnail,
} from "../../../shared/ui";
import { DeviceRelationsModal } from "./DeviceRelationsModal";
import { capitalizeTerm, useVocabulary } from "../../../shared/vocabulary";

type RelationView = "games" | "missions" | null;

export function DeviceCard({
  data,
  device,
  onEdit,
  onChangePriority,
  onSelectGame,
  onEditMission,
  onOpenCollection,
}: {
  data: QuestData;
  device: Resource;
  onEdit(): void;
  onChangePriority(priority: string): void;
  onSelectGame(id: string): void;
  onEditMission(id: string): void;
  onOpenCollection?(): void;
}) {
  const terms = useVocabulary();
  const [relationView, setRelationView] = useState<RelationView>(null);
  const visible = visibleCatalogGames(data);
  const games = visible
    .map(game => ({
      game,
      copies: game.copies.filter(copy => copyDeviceIds(data, copy).includes(device.id)),
    }))
    .filter(item => item.copies.length > 0);
  const missions = activeMissions(data).filter(
    mission =>
      visible.some(game => game.id === mission.gameId) &&
      (mission.activeDeviceId === device.id ||
        (!mission.activeDeviceId &&
          normalize(mission.activeDevice).includes(normalize(device.name.split(" / ")[0]))))
  );

  return (
    <>
      <CardSurface className="platform-card">
        <CardTopline>
          <EntityThumbnail src={device.cover} kind="resource" />
          <StatusChip tone={device.active ? "status-green" : "status-purple"}>
            {device.kind}
          </StatusChip>
          <PrioritySelectChip
            value={device.priority}
            options={data.catalogs.priorities}
            label="Prioridad de uso"
            onChange={onChangePriority}
          />
        </CardTopline>

        <button
          type="button"
          className="platform-card-title"
          aria-label={`Editar ${device.name}`}
          onClick={onEdit}
        >
          {device.name}
        </button>
        {device.notes && <p className="platform-card-notes">{device.notes}</p>}
        <small>
          Último uso registrado:{" "}
          {formatDate(lastCatalogUse(data, "resource", device.id, device.name))}
        </small>
        <small>{device.active ? "Disponible" : "No disponible"}</small>
        <div className="platform-compatible">
          <small>{capitalizeTerm(terms.channels)} compatibles</small>
          <p>
            {data.catalogs.platforms
              .filter(
                channel =>
                  channel.active &&
                  (channel.compatibleResourceIds === undefined ||
                    channel.compatibleResourceIds.includes(device.id))
              )
              .map(channel => channel.name)
              .join(" · ") || "Ninguno configurado"}
          </p>
        </div>

        <div className="platform-metrics">
          <button type="button" aria-haspopup="dialog" onClick={() => setRelationView("games")}>
            <strong>{games.length}</strong> {terms.activities}
          </button>
          <button type="button" aria-haspopup="dialog" onClick={() => setRelationView("missions")}>
            <strong>{missions.length}</strong> {terms.missions} activas
          </button>
        </div>

        <div className="platform-card-actions">
          <Button onClick={onEdit}>Editar</Button>
          {onOpenCollection && <Button onClick={onOpenCollection}>Ver {terms.activities}</Button>}
        </div>
      </CardSurface>

      {relationView && (
        <DeviceRelationsModal
          data={data}
          device={device}
          view={relationView}
          games={games}
          missions={missions}
          onClose={() => setRelationView(null)}
          onSelectGame={onSelectGame}
          onEditMission={onEditMission}
        />
      )}
    </>
  );
}
