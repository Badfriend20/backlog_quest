import type { Activity, Priority } from "../domain/model";
import { priorities } from "./labels";
import { Button, Field } from "./primitives";
export function ActivityCard({
  activity: a,
  priorityLabel,
  onOpen,
  onPriority,
  busy,
}: {
  activity: Activity;
  priorityLabel: (p: Priority) => string;
  onOpen: () => void;
  onPriority: (p: Priority) => void;
  busy: boolean;
}) {
  return (
    <article className="activity-card">
      <div className="cover" aria-hidden>
        {a.cover && /^https?:\/\//i.test(a.cover) ? (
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
        {a.accesses.length} accesos · {a.executions.length} ejecuciones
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
