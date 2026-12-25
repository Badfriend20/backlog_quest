import type { Activity, QuestData } from "../../../shared/kernel/quest";
import {
  Button,
  CardOpenButton,
  CardTopline,
  CheckRow,
  LibraryCard,
  PrioritySelectChip,
  Icon,
  StatusChip,
} from "../../../shared/ui";
import { ActivityCover } from "./ActivityCover";
import { statusClass } from "../../../shared/kernel/questSelectors";
import { activityStatusLabel, useVocabulary } from "../../../shared/vocabulary";
export function LibraryActivityCard({
  game,
  layout,
  data,
  active,
  selected,
  onToggle,
  onSelectGame,
  onActivate,
  onChangePriority,
}: {
  game: Activity;
  layout: "grid" | "list";
  data: QuestData;
  active: boolean;
  selected: boolean | null;
  onToggle(id: string, checked: boolean): void;
  onSelectGame(id: string): void;
  onActivate(id: string): void;
  onChangePriority(id: string, priority: string): void;
}) {
  const terms = useVocabulary();
  const channels = [...new Set(game.copies.map(copy => copy.library))];
  return (
    <LibraryCard className="library-activity-card" data-selected={selected === true}>
      {selected !== null && (
        <CheckRow>
          <input
            type="checkbox"
            checked={selected}
            onChange={e => onToggle(game.id, e.target.checked)}
          />
          <span>Seleccionar {game.title}</span>
        </CheckRow>
      )}
      <CardOpenButton
        className="library-card-open"
        type="button"
        aria-label={`Abrir ${game.title}`}
        onClick={() => onSelectGame(game.id)}
      >
        {game.cover && (
          <ActivityCover key={game.cover} src={game.cover} className="library-cover" />
        )}
        <h3>
          {game.favorite ? "★ " : ""}
          {game.archived ? "[Archivado] " : ""}
          {game.private && <Icon name="lock" size={16} />} {game.title}
        </h3>
        <div className="library-copy-summary">
          <Icon name="platforms" size={15} />
          <span>
            {channels.length ? channels.slice(0, 2).join(" · ") : "Sin modalidades"}
            {channels.length > 2 ? ` +${channels.length - 2}` : ""}
          </span>
        </div>
        {layout === "list" && (game.progress.chapter || game.notes) && (
          <p className="library-card-note">
            {game.progress.chapter ? `Punto actual: ${game.progress.chapter}` : game.notes}
          </p>
        )}
        <div className="library-card-metrics">
          <span>
            <strong>{game.progress.completions}</strong>{" "}
            {game.progress.completions === 1 ? "terminación" : "terminaciones"}
          </span>
          <span>
            <strong>{game.progress.replays}</strong>{" "}
            {game.progress.replays === 1 ? terms.repetition : terms.repetitions}
          </span>
        </div>
      </CardOpenButton>
      <CardTopline className="library-card-status">
        <StatusChip tone={statusClass(game.status)}>
          {activityStatusLabel(game.status, terms)}
        </StatusChip>
        <PrioritySelectChip
          value={game.priority}
          options={data.catalogs.priorities}
          onChange={nextPriority => onChangePriority(game.id, nextPriority)}
        />
      </CardTopline>
      {active && <span className="library-active">En misión activa</span>}
      {!game.archived && (
        <Button size="compact" fullWidth onClick={() => onActivate(game.id)}>
          Gestionar {terms.journeys}
        </Button>
      )}
    </LibraryCard>
  );
}
