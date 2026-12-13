import type { Activity, QuestData } from "../../../shared/kernel/quest";
import { Button, CardSurface, Stack, StatusChip, ChipList } from "../../../shared/ui";
import { formatDate, statusClass } from "../../../shared/kernel/questSelectors";
import { activityStatusLabel, capitalizeTerm, useVocabulary } from "../../../shared/vocabulary";
import { dependencyLabel } from "../../../shared/kernel/privacy";
import { ActivityCover } from "./ActivityCover";
import { ActivityManagement } from "./ActivityManagement";
import { ActivityExtras } from "./ActivityExtras";
import styled from "styled-components";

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
  onSave,
  onDuplicate,
  onCover,
}: {
  game: Activity;
  data: QuestData;
  onBack(): void;
  onEdit(): void;
  onActivate(): void;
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
        {game.cover && (
          <ActivityCover key={game.cover} src={game.cover} className="detail-cover" />
        )}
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
        <Button variant="primary" disabled={active || game.archived} onClick={onActivate}>
          {active ? "Misión activa" : "Activar misión"}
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
          {!game.copies.length && <p>No hay {terms.variants}.</p>}
          {game.copies.map(copy => (
            <div key={copy.id}>
              <strong>
                {copy.library} · {copy.ownership}
              </strong>
              <p>
                {copy.device} · {activityStatusLabel(copy.status, terms)}
              </p>
            </div>
          ))}
        </CardSurface>
        <CardSurface>
          <h3>
            {capitalizeTerm(terms.contents)} ({game.contents.length})
          </h3>
          {!game.contents.length && <p>No hay {terms.contents}.</p>}
          {game.contents.map(content => (
            <div key={content.id}>
              <strong>{content.title}</strong>
              <p>
                {activityStatusLabel(contentStatuses[content.status], terms)} · {content.notes}
              </p>
            </div>
          ))}
        </CardSurface>
        <CardSurface>
          <h3>
            {capitalizeTerm(terms.journeys)} ({game.playthroughs.length})
          </h3>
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
