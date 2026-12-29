import { coverSource } from "./cover-field";
import type { Activity, Priority } from "../domain/model";
import { priorities } from "./labels";
import { completionCount } from "../domain/compatibility";
import { Button, Field } from "./primitives";
export function ActivityCard({
  activity: a,
  priorityLabel,
  repetitionLabel,
  onOpen,
  onPriority,
  busy,
  selection,
}: {
  activity: Activity;
  priorityLabel: (p: Priority) => string;
  repetitionLabel: string;
  onOpen: () => void;
  onPriority: (p: Priority) => void;
  busy: boolean;
  selection?: { checked: boolean; onChange: (v: boolean) => void };
}) {
  return (
    <article className="activity-card">
      {selection && (
        <label className="check">
          <input
            type="checkbox"
            checked={selection.checked}
            onChange={e => selection.onChange(e.target.checked)}
          />
          Seleccionar
        </label>
      )}
      <div className="cover" aria-hidden>
        {coverSource(a.cover) ? (
          <img
            src={a.cover}
            alt=""
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={e => {
              e.currentTarget.hidden = true;
            }}
          />
        ) : null}
        <span>▦</span>
      </div>
      <h2>{a.title}</h2>
      <small>
        {completionCount(a)} {completionCount(a) === 1 ? "terminación" : "terminaciones"} ·{" "}
        {Math.max(0, completionCount(a) - 1)} {repetitionLabel}
        {a.archived ? " · Archivada" : ""}
        {a.private ? " · Privada" : ""}
        {a.favorite ? " · Favorita" : ""}
      </small>
      <div className="card-actions">
        <Field label="Prioridad">
          <select
            aria-label={`Prioridad de ${a.title}`}
            value={a.priority}
            disabled={busy}
            onChange={e => onPriority(e.target.value as Priority)}
          >
            {(Object.keys(priorities) as Priority[]).map(p => (
              <option key={p} value={p}>
                {priorityLabel(p)}
              </option>
            ))}
          </select>
        </Field>
        <Button onClick={onOpen}>Ver detalle</Button>
      </div>
    </article>
  );
}
