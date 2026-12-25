import type { Activity, QuestData } from "../../../shared/kernel/quest";
import { Button, CardSurface, Stack, StatusChip, ChipList } from "../../../shared/ui";
import { formatDate, statusClass } from "../../../shared/kernel/questSelectors";
import { activityStatusLabel, capitalizeTerm, useVocabulary } from "../../../shared/vocabulary";
import { dependencyLabel } from "../../../shared/kernel/privacy";
import { ActivityCover } from "./ActivityCover";
import { ActivityManagement } from "./ActivityManagement";
import { ActivityExtras } from "./ActivityExtras";
import styled from "styled-components";
import type { GameEditorStart } from "./gameEditorTypes";

const contentStatuses = {
  "not-started": "Pendiente",
  active: "En curso",
  paused: "Pausado",
  finished: "Terminado",
  completed: "Completado",
  abandoned: "Abandonado",
};
const DetailCoverSurface = styled(CardSurface)`
  .detail-cover {
    display: block;
    width: 100%;
    max-height: 260px;
    object-fit: contain;
    border-radius: 12px;
  }
`;
const DetailGrid = styled.div`
  display: grid;
  gap: 16px;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
  article {
    display: grid;
    align-content: start;
    gap: 8px;
    overflow-wrap: anywhere;
  }
  .creation-shortcuts {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  ul {
    padding-left: 20px;
    margin: 0;
  }
`;

export function ActivityDetail({
  game,
  data,
  onBack,
  onEdit,
  onActivate,
  onManageRelations,
  onRetireRelation,
  onSave,
  onDuplicate,
  onCover,
}: {
  game: Activity;
  data: QuestData;
  onBack(): void;
  onEdit(): void;
  onActivate(): void;
  onManageRelations?(start: GameEditorStart): void;
  onRetireRelation?(kind: "copy" | "content", id: string, value: boolean): void;
  onSave(game: Activity): void;
  onDuplicate?(): void;
  onCover?(cover: string | undefined): void;
}) {
  const terms = useVocabulary();
  const active = data.missions.some(
    mission => mission.gameId === game.id && mission.status === "active"
  );
  return (
    <Stack>
      <Button onClick={onBack}>← Volver</Button>
      <DetailCoverSurface>
        {game.cover && <ActivityCover key={game.cover} src={game.cover} className="detail-cover" />}
        <StatusChip tone={statusClass(game.status)}>
          {activityStatusLabel(game.status, terms)}
        </StatusChip>
        <h2>{game.title}</h2>
        {(game.favorite || game.archived || game.tags.length > 0) && (
          <ChipList>
            {game.favorite && <span>Favorito</span>}
            {game.archived && <span>Archivado</span>}
            {game.tags.map(tag => (
              <span key={tag}>{tag}</span>
            ))}
          </ChipList>
        )}
        <p>{game.notes}</p>
        <p>
          {game.progress.chapter || "Sin punto actual"} · {game.progress.completions} terminaciones
        </p>
        <Button onClick={onEdit}>Editar {terms.activity}</Button>{" "}
        <Button variant="primary" onClick={onActivate}>
          Gestionar {terms.journeys}
        </Button>
      </DetailCoverSurface>
      <ActivityManagement
        game={game}
        active={active}
        onSave={onSave}
        onDuplicate={onDuplicate}
        onCover={onCover}
      />
      <DetailGrid>
        <CardSurface>
          <h3>
            {capitalizeTerm(terms.variants)} ({game.copies.length})
          </h3>
          {onManageRelations && (
            <div className="creation-shortcuts">
              <Button
                variant="primary"
                size="compact"
                onClick={() => onManageRelations({ tab: "copies", add: true })}
              >
                + Agregar {terms.variant}
              </Button>
              {!!game.copies.length && (
                <Button size="compact" onClick={() => onManageRelations({ tab: "copies" })}>
                  Administrar
                </Button>
              )}
            </div>
          )}
          {!game.copies.length && (
            <p>
              Aún no has registrado cómo accedes a esta actividad. Puedes hacerlo cuando quieras.
            </p>
          )}
          {game.copies.map(copy => (
            <div key={copy.id}>
              <strong>{[copy.library, copy.ownership].filter(Boolean).join(" · ")}</strong>
              <p>
                {copy.device} ·{" "}
                {copy.retired ? "Retirada" : activityStatusLabel(copy.status, terms)}
              </p>
              {onRetireRelation && (
                <Button
                  size="compact"
                  onClick={() => onRetireRelation("copy", copy.id, !copy.retired)}
                >
                  {copy.retired ? "Restaurar" : "Retirar"}
                </Button>
              )}
            </div>
          ))}
        </CardSurface>
        <CardSurface>
          <h3>
            {capitalizeTerm(terms.contents)} ({game.contents.length})
          </h3>
          {onManageRelations && (
            <div className="creation-shortcuts">
              <Button
                variant="primary"
                size="compact"
                onClick={() => onManageRelations({ tab: "contents", add: true })}
              >
                + Agregar {terms.content}
              </Button>
              {!!game.contents.length && (
                <Button size="compact" onClick={() => onManageRelations({ tab: "contents" })}>
                  Administrar
                </Button>
              )}
            </div>
          )}
          {!game.contents.length && (
            <p>Sin subdivisiones. Puedes agregarlas cuando las necesites.</p>
          )}
          {game.contents.map(content => (
            <div key={content.id}>
              <strong>{content.title}</strong>
              <p>
                {content.retired
                  ? "Retirado"
                  : activityStatusLabel(contentStatuses[content.status], terms)}{" "}
                · {content.notes}
              </p>
              {onRetireRelation && (
                <Button
                  size="compact"
                  onClick={() => onRetireRelation("content", content.id, !content.retired)}
                >
                  {content.retired ? "Restaurar" : "Retirar"}
                </Button>
              )}
            </div>
          ))}
        </CardSurface>
        <CardSurface>
          <h3>
            {capitalizeTerm(terms.journeys)} ({game.playthroughs.length})
          </h3>
          {onManageRelations && (
            <Button size="compact" onClick={onActivate}>
              Administrar {terms.journeys}
            </Button>
          )}
          {!game.playthroughs.length && <p>No hay {terms.journeys}.</p>}
          {game.playthroughs.map(play => (
            <div key={play.id}>
              <strong>
                #{play.number} · {play.contentTitle ?? play.platform}
              </strong>
              <p>
                {play.device} · {activityStatusLabel(play.status, terms)} ·{" "}
                {formatDate(play.finishedAt ?? play.startedAt)}
              </p>
            </div>
          ))}
        </CardSurface>
        <CardSurface>
          <h3>Planificación</h3>
          <p>
            {game.priority} · {game.suggestedSession}
          </p>
          <p>Disponible desde: {formatDate(game.availableFrom)}</p>
          <p>
            Dependencias:{" "}
            {game.dependencies
              .map(id =>
                dependencyLabel(
                  data.games.find(item => item.id === id),
                  !data.preferences.hidePrivateByDefault || game.private
                )
              )
              .join(", ") || "Ninguna"}
          </p>
        </CardSurface>
      </DetailGrid>
      <ActivityExtras game={game} onSave={onSave} />
    </Stack>
  );
}
