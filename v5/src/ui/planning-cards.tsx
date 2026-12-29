import type { Activity, Priority, SpaceDocument } from "../domain/model";
import { assignmentLabel } from "../domain/planning";
import type { Candidate } from "../domain/planning";
import { moveIntents, quickMovePosition } from "../application/planning";
import type { QuickMove } from "../application/planning";
import { changeActivityPriority } from "../application/commands";
import { Button, Field } from "./primitives";
import { ActivityCardBase } from "./activity-card-base";
import { priorityKeys, priorityName } from "./core-shared";
import type { StageProps } from "./core-shared";
import { termsFor, lower } from "./labels";

export function InlinePriority({
  space,
  a,
  busy,
  commit,
}: { space: SpaceDocument; a: Activity } & StageProps) {
  return (
    <Field label="Prioridad">
      <select
        aria-label={`Prioridad de ${a.title}`}
        value={a.priority}
        disabled={busy}
        onChange={e =>
          void commit(
            w => changeActivityPriority(w, a.id, e.target.value as Priority),
            "Prioridad actualizada."
          )
        }
      >
        {priorityKeys.map(p => (
          <option key={p} value={p}>
            {priorityName(space, p)}
          </option>
        ))}
      </select>
    </Field>
  );
}
const quickMoves: { move: QuickMove; label: string }[] = [
  { move: "up", label: "Subir" },
  { move: "down", label: "Bajar" },
  { move: "middle", label: "Mitad" },
  { move: "twoThirds", label: "Dos tercios" },
  { move: "end", label: "Final" },
];
export function QuickMoves({
  space,
  activity,
  busy,
  commit,
}: { space: SpaceDocument; activity: Activity } & StageProps) {
  return (
    <div className="actions">
      {quickMoves.map(({ move, label }) => {
        const position = quickMovePosition(space, activity.id, move);
        return (
          <Button
            key={move}
            aria-label={label + " " + activity.title}
            disabled={busy || position === undefined}
            onClick={() => {
              if (position !== undefined)
                void commit(w => moveIntents(w, [activity.id], position), "Posición actualizada.");
            }}
          >
            {label}
          </Button>
        );
      })}
    </div>
  );
}
export function SuggestedCard({
  space,
  c,
  onOpen,
  onStart,
  onDefer,
  ...props
}: {
  space: SpaceDocument;
  c: Candidate;
  onOpen: () => void;
  onStart: () => void;
  onDefer?: () => void;
} & StageProps) {
  return (
    <ActivityCardBase
      className="queue-card suggested-card"
      title={c.activity.title}
      cover={c.activity.cover}
      subtitle={assignmentLabel(space, c.activity, c.context)}
      accessory={<InlinePriority space={space} a={c.activity} {...props} />}
      primaryAction={
        <Button variant="primary" disabled={props.busy} onClick={onStart}>
          Preparar {lower(termsFor(space).execution)}
        </Button>
      }
      secondaryActions={
        <>
          <Button onClick={onOpen}>Ver detalle</Button>
          {onDefer && (
            <Button disabled={props.busy} onClick={onDefer}>
              Aplazar
            </Button>
          )}
        </>
      }
    >
      <details>
        <summary>Por qué se sugiere</summary>
        <ul>
          {c.reasons.map((r, i) => (
            <li key={i}>
              {r
                .replace(
                  /Prioridad de actividad: (critical|high|normal|low)/,
                  (_, p: Priority) => "Prioridad de actividad: " + priorityName(space, p)
                )
                .replace(
                  /Prioridad de uso: (critical|high|normal|low)/,
                  (_, p: Priority) => "Prioridad de uso: " + priorityName(space, p)
                )}
            </li>
          ))}
        </ul>
      </details>
      <details>
        <summary>Mover en Lista</summary>
        <p>Solo cambia el orden manual; la recomendación se vuelve a calcular.</p>
        <QuickMoves space={space} activity={c.activity} {...props} />
      </details>
    </ActivityCardBase>
  );
}
