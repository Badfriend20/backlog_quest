import { useState } from "react";
import type { PeriodGoal, SpaceDocument } from "../domain/model";
import { periodValue } from "../domain/agenda";
import { localDay } from "../domain/compatibility";
import { savePeriodGoal } from "../application/planning";
import { id } from "../application/commands";
import { Button, Field, Empty } from "./primitives";
import type { StageProps } from "./core-shared";
const metricNames = {
  minutes: "Minutos reales",
  sessions: "Sesiones registradas",
  completed: "Terminaciones acreditadas",
};
export function PeriodGoals({
  space,
  busy,
  commit,
  editable = false,
}: { space: SpaceDocument; editable?: boolean } & StageProps) {
  const [period, setPeriod] = useState(localDay().slice(0, 7)),
    [metric, setMetric] = useState<PeriodGoal["metric"]>("completed"),
    [target, setTarget] = useState("1");
  const goals = space.settings.periodGoals ?? [];
  return (
    <section className="panel">
      <h2 id="settings-goals" tabIndex={-1}>
        Metas por periodo
      </h2>
      {goals.length ? (
        goals.map(g => (
          <div className="inset" key={g.id}>
            <strong>
              {g.period} · {metricNames[g.metric]}
            </strong>
            <p>
              {periodValue(space, g)} / {g.target}
            </p>
            <progress
              aria-label={metricNames[g.metric]}
              max={g.target}
              value={Math.min(g.target, periodValue(space, g))}
            />
            {editable && (
              <Button
                disabled={busy}
                onClick={() => void commit(w => savePeriodGoal(w, null, g.id), "Meta retirada.")}
              >
                Quitar meta
              </Button>
            )}
          </div>
        ))
      ) : (
        <Empty
          title="Sin metas por periodo"
          description="El progreso solo cuenta hechos con fecha, no estimaciones."
        />
      )}
      {editable && (
        <form
          onSubmit={e => {
            e.preventDefault();
            if (
              /^\d{4}(-(?:0[1-9]|1[0-2]))?$/.test(period) &&
              Number.isInteger(+target) &&
              +target > 0
            )
              void commit(
                w =>
                  savePeriodGoal(
                    w,
                    {
                      id: goals.find(g => g.period === period && g.metric === metric)?.id ?? id(),
                      period,
                      metric,
                      target: +target,
                    },
                    goals.find(g => g.period === period && g.metric === metric)?.id ?? ""
                  ),
                "Meta guardada."
              );
          }}
        >
          <Field label="Periodo (AAAA o AAAA-MM)">
            <input
              value={period}
              onChange={e => setPeriod(e.target.value)}
              pattern="[0-9]{4}(-[0-9]{2})?"
              required
            />
          </Field>
          <Field label="Medida">
            <select
              value={metric}
              onChange={e => setMetric(e.target.value as PeriodGoal["metric"])}
            >
              {Object.entries(metricNames).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Objetivo">
            <input
              type="number"
              min={1}
              value={target}
              onChange={e => setTarget(e.target.value)}
              required
            />
          </Field>
          <Button
            variant="primary"
            type="submit"
            disabled={
              busy ||
              !/^\d{4}(-(?:0[1-9]|1[0-2]))?$/.test(period) ||
              !Number.isInteger(+target) ||
              +target < 1
            }
          >
            Guardar meta
          </Button>
        </form>
      )}
    </section>
  );
}
