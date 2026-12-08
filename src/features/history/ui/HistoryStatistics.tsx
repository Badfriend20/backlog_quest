import { CardSurface } from "../../../shared/ui";
import styled from "styled-components";
import { useVocabulary, capitalizeTerm } from "../../../shared/vocabulary";
import type { historyStats, HistoryRow, HistoryFilters } from "../domain/history";
import { HistoryCharts } from "./HistoryCharts";
const Stats = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 140px), 1fr));
  gap: 12px;
  strong {
    display: block;
    font-size: 1.5rem;
  }
`;
export function HistoryStatistics({
  stats,
  rows,
  filters,
}: {
  stats: ReturnType<typeof historyStats>;
  rows: HistoryRow[];
  filters: HistoryFilters;
}) {
  const terms = useVocabulary();
  const values = [
    { label: capitalizeTerm(terms.journeys) + " con cierre", value: stats.closed },
    { label: "Terminaciones", value: stats.completed },
    { label: capitalizeTerm(terms.repetitions) + " con éxito", value: stats.repeated },
    { label: "Sesiones registradas", value: stats.sessions.length },
    { label: "Horas reales registradas", value: Math.round(stats.minutes / 6) / 10 },
  ];
  return (
    <>
      <Stats>
        {values.map(item => (
          <CardSurface key={item.label}>
            <strong>{item.value}</strong>
            <small>{item.label}</small>
          </CardSurface>
        ))}
      </Stats>
      <small>
        Terminaciones y repeticiones cuentan recorridos cerrados con resultado exitoso; las
        repeticiones usan número de recorrido superior a 1. Los minutos reales solo usan fecha,
        actividad, búsqueda por título/notas y privacidad; no tienen canal, recurso ni resultado
        asignados.
      </small>
      <HistoryCharts rows={rows} sessions={stats.sessions} filters={filters} />
      <CardSurface>
        <h3>Comparativa por {terms.resource}</h3>
        {stats.resources.map((item, index) => (
          <p key={item.label + index}>
            {item.label} · {item.closed} {item.closed === 1 ? "cierre" : "cierres"} ·{" "}
            {item.completed} {item.completed === 1 ? "terminación" : "terminaciones"} ·{" "}
            {item.repeated} {item.repeated === 1 ? terms.repetition : terms.repetitions}
          </p>
        ))}
        {!stats.resources.length && <p>Sin cierres en este periodo.</p>}
      </CardSurface>
    </>
  );
}
