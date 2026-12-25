import type { Activity } from "../../../shared/kernel/quest";
import { duplicateActivity } from "../../../shared/kernel/activityTools";
import { updateActivityExtras } from "../../../shared/kernel/activityExtras";
import { ActivityDetail, type GameEditorStart } from "../../games";
import { setRelationRetired } from "../application/relationLifecycle";
import { appendGame } from "../application/backlogMutations";
import type { useBacklogCommands } from "../application/useBacklogCommands";
export function AppActivityDetail({
  game,
  commands,
  onBack,
  onEdit,
  onActivate,
  onManageRelations,
}: {
  game: Activity;
  commands: ReturnType<typeof useBacklogCommands>;
  onBack(): void;
  onEdit(): void;
  onActivate(): void;
  onManageRelations(start: GameEditorStart): void;
}) {
  return (
    <ActivityDetail
      game={game}
      data={commands.data}
      onBack={onBack}
      onEdit={onEdit}
      onActivate={onActivate}
      onManageRelations={onManageRelations}
      onRetireRelation={(kind, id, value) => {
        try {
          commands.commitPersisted(
            current => setRelationRetired(current, game.id, kind, id, value),
            value ? "Relación retirada sin perder historial." : "Relación restaurada."
          );
        } catch (error) {
          commands.notify(
            error instanceof Error ? error.message : "No se pudo cambiar la relación."
          );
        }
      }}
      onCover={cover =>
        commands.commit(current => {
          const stored = current.games.find(item => item.id === game.id);
          return stored ? updateActivityExtras(current, { ...stored, cover }) : current;
        }, "Portada actualizada.")
      }
      onDuplicate={() =>
        commands.commit(
          current => appendGame(current, duplicateActivity(current, game)),
          "Actividad duplicada sin historial."
        )
      }
      onSave={updated =>
        commands.commit(
          current => updateActivityExtras(current, updated),
          "Seguimiento actualizado."
        )
      }
    />
  );
}
