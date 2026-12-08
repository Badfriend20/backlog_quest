import { useState } from "react";
import type { ActualSession } from "../../../shared/kernel/quest";
import type { HistoryRow, HistoryFilters } from "../domain/history";
import { useVocabulary, capitalizeTerm } from "../../../shared/vocabulary";
import { CardSurface } from "../../../shared/ui";
import styled from "styled-components";
const Bars = styled.div`
  display: grid;
  gap: 10px;
  .bar-row {
    display: grid;
    grid-template-columns: 74px 1fr 54px;
    gap: 8px;
    align-items: center;
  }
  .track {
    height: 12px;
    background: var(--panel-2);
    border-radius: 8px;
    overflow: hidden;
  }
  .fill {
    height: 100%;
    background: var(--purple);
    border-radius: 8px;
    transition: width 220ms ease;
  }
`;
export function HistoryCharts({
  rows,
  sessions,
  filters,
}: {
  rows: HistoryRow[];
  sessions: ActualSession[];
  filters: HistoryFilters;
}) {
  const terms = useVocabulary();
  const [metric, setMetric] = useState<"closed" | "minutes">("closed");
  const records =
    metric === "closed"
      ? rows.flatMap(({ play }) =>
          play.finishedAt ? [{ month: play.finishedAt.slice(0, 7), amount: 1 }] : []
        )
      : sessions.map(session => ({ month: session.date.slice(0, 7), amount: session.minutes }));
  const current = new Date().toISOString().slice(0, 7);
  const sorted = records.map(record => record.month).sort();
  const last =
    filters.to?.slice(0, 7) ||
    [sorted.at(-1) ?? current, filters.from?.slice(0, 7) ?? current, current].sort().at(-1)!;
  const end = new Date(last + "-01T12:00:00");
  const first = filters.from?.slice(0, 7) || [sorted[0] ?? last, last].sort()[0];
  const start = new Date(first + "-01T12:00:00");
  const span = Math.max(
    1,
    (end.getFullYear() - start.getFullYear()) * 12 + end.getMonth() - start.getMonth() + 1
  );
  const yearMode = span > 24 || filters.group === "year";
  const months = Array.from({ length: Math.min(span, 24) }, (_, i) => {
    const d = new Date(end);
    d.setMonth(d.getMonth() - Math.min(span, 24) + 1 + i);
    return d.toISOString().slice(0, 7);
  });
  const keys = yearMode
    ? Array.from(
        { length: Math.max(1, Math.min(100, end.getFullYear() - start.getFullYear() + 1)) },
        (_, i) => String(start.getFullYear() + i)
      )
    : months;
  const counts = new Map(keys.map(key => [key, 0]));
  for (const record of records) {
    const key = yearMode ? record.month.slice(0, 4) : record.month;
    if (counts.has(key)) counts.set(key, (counts.get(key) ?? 0) + record.amount);
  }
  const max = Math.max(1, ...counts.values());
  return (
    <CardSurface>
      <h3>Evolución por {yearMode ? "año" : "mes"}</h3>
      <label>
        Métrica
        <select
          value={metric}
          onChange={event => setMetric(event.target.value === "minutes" ? "minutes" : "closed")}
        >
          <option value="closed">{capitalizeTerm(terms.journeys)} con cierre</option>
          <option value="minutes">Minutos registrados</option>
        </select>
      </label>
      <Bars>
        {[...counts].map(([month, count]) => (
          <div key={month} className="bar-row">
            <span>{month}</span>
            <div className="track" aria-hidden="true">
              <div className="fill" style={{ width: `${(count / max) * 100}%` }} />
            </div>
            <strong>{count}</strong>
          </div>
        ))}
      </Bars>
      <small>
        {metric === "minutes"
          ? "Solo sesiones realmente registradas."
          : "Incluye registros con fecha de cierre, independientemente del resultado."}
      </small>
    </CardSurface>
  );
}
