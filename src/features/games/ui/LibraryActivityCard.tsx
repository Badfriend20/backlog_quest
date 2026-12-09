import type { Activity, QuestData } from "../../../shared/kernel/quest";
import {
  Button,
  CardOpenButton,
  CardTopline,
  CheckRow,
  ChipList,
  LibraryCard,
  PrioritySelectChip,
  Icon,
  ProgressRow,
  StatusChip,
} from "../../../shared/ui";
import { statusClass } from "../../../shared/kernel/questSelectors";
import { activityStatusLabel, useVocabulary } from "../../../shared/vocabulary";
export function LibraryActivityCard({
  game,
  data,
  active,
  selected,
  onToggle,
  onSelectGame,
  onActivate,
  onChangePriority,
}: {
  game: Activity;
  data: QuestData;
  active: boolean;
  selected: boolean | null;
  onToggle(id: string, checked: boolean): void;
  onSelectGame(id: string): void;
  onActivate(id: string): void;
  onChangePriority(id: string, priority: string): void;
}) {
  const terms = useVocabulary();
  return (
    <LibraryCard key={game.id}>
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
      {game.cover && (
        <img
          src={game.cover}
          alt=""
          loading="lazy"
          style={{ width: "100%", height: 120, objectFit: "cover", borderRadius: 8 }}
        />
      )}
      <CardTopline>
        <StatusChip tone={statusClass(game.status)}>
          {activityStatusLabel(game.status, terms)}
        </StatusChip>
        <PrioritySelectChip
          value={game.priority}
          options={data.catalogs.priorities}
          onChange={nextPriority => onChangePriority(game.id, nextPriority)}
        />
      </CardTopline>
      <CardOpenButton
        type="button"
        aria-label={`Abrir ${game.title}`}
        onClick={() => onSelectGame(game.id)}
      >
        <h3>
          {game.favorite ? "★ " : ""}
          {game.archived ? "[Archivado] " : ""}
          {game.private && <Icon name="lock" size={16} />} {game.title}
        </h3>
        <p>
          {game.progress.chapter
            ? `Punto actual: ${game.progress.chapter}`
            : game.notes || "Sin notas."}
        </p>
        <ProgressRow>
          <span>
            {game.progress.completions}{" "}
            {game.progress.completions === 1 ? "terminación" : "terminaciones"}
          </span>
          <span>
            {game.progress.replays}{" "}
            {game.progress.replays === 1 ? terms.repetition : terms.repetitions}
          </span>
        </ProgressRow>
        <ChipList>
          {game.copies.slice(0, 3).map(copy => (
            <span key={copy.id}>{copy.library}</span>
          ))}
          {game.copies.length > 3 && <span>+{game.copies.length - 3}</span>}
        </ChipList>
      </CardOpenButton>
      {!active && !game.archived && (
        <Button size="compact" fullWidth onClick={() => onActivate(game.id)}>
          Activar misión
        </Button>
      )}
    </LibraryCard>
  );
}
