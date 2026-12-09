import { useState } from "react";
import styled from "styled-components";
import type { QuestData } from "../../../shared/kernel/quest";
import { generateSchedule, formatDate } from "../../../shared/kernel/questSelectors";
import type { CalendarChange } from "../../../shared/kernel/calendarOverrides";
import { scheduleLoad } from "../../../shared/kernel/calendarOverrides";
import { calendarIcs } from "../../../shared/kernel/calendarExport";
import { CalendarDayActions } from "./CalendarDayActions";
import { Button, CardSurface } from "../../../shared/ui";

const Calendar = styled.div`
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 4px;
  button {
    min-width: 0;
    padding: 6px 2px;
    min-height: 48px;
    display: grid;
    gap: 3px;
    justify-items: center;
  }
  button[aria-pressed="true"] {
    border: 2px solid var(--purple);
  }
  small {
    font-size: 0.75rem;
    color: var(--muted);
    text-align: center;
  }
`;
export function MonthlyCalendar({
  data,
  onEditMission,
  onCalendarChange,
  onRemoveCalendarChange,
}: {
  data: QuestData;
  onEditMission(id: string): void;
  onCalendarChange?(change: CalendarChange): string | undefined;
  onRemoveCalendarChange?(id: string): string | undefined;
}) {
  const [month, setMonth] = useState(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1, 12)
  );
  const [selected, setSelected] = useState<string | null>(null);
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const items = generateSchedule(data, month, days).map(day => ({
    ...day,
    missions: day.missions.filter(
      item => !item.game.private || !data.preferences.hidePrivateByDefault
    ),
  }));
  const offset = (month.getDay() - data.preferences.weekStartsOn + 7) % 7;

  const today = new Date();
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  const day =
    items.find(item => item.date === selected) ?? items.find(item => item.date >= todayKey);
  const past =
    month.getFullYear() < today.getFullYear() ||
    (month.getFullYear() === today.getFullYear() && month.getMonth() < today.getMonth());
  function move(amount: number) {
    setMonth(current => new Date(current.getFullYear(), current.getMonth() + amount, 1, 12));
    setSelected(null);
  }
  return (
    <CardSurface>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
        <Button
          disabled={
            past ||
            (month.getFullYear() === today.getFullYear() && month.getMonth() === today.getMonth())
          }
          onClick={() => move(-1)}
        >
          Anterior
        </Button>
        <h2>{month.toLocaleDateString("es-MX", { month: "long", year: "numeric" })}</h2>
        <Button onClick={() => move(1)}>Siguiente</Button>
        <Button
          onClick={() => {
            setMonth(new Date(today.getFullYear(), today.getMonth(), 1, 12));
            setSelected(todayKey);
          }}
        >
          Hoy
        </Button>
      </div>
      <p>
        Proyección de las reglas activas, no sesiones históricas. Las fechas pasadas no se
        proyectan.
      </p>
      <p>
        Carga estimada del mes futuro:{" "}
        {scheduleLoad(items.filter(item => item.date >= todayKey)).min}–
        {scheduleLoad(items.filter(item => item.date >= todayKey)).max} min
      </p>
      <Button
        onClick={() => {
          const start = month < today ? today : month;
          const count = days - start.getDate() + 1;
          const url = URL.createObjectURL(
            new Blob([calendarIcs(data, start, count)], { type: "text/calendar;charset=utf-8" })
          );
          const link = document.createElement("a");
          link.href = url;
          link.download = "backlog-quest-mes.ics";
          link.click();
          URL.revokeObjectURL(url);
        }}
      >
        Exportar mes ICS
      </Button>
      <Calendar>
        {Array.from({ length: 7 }, (_, i) => (
          <small key={i}>
            {["D", "L", "M", "X", "J", "V", "S"][(i + data.preferences.weekStartsOn) % 7]}
          </small>
        ))}
        {Array.from({ length: offset }, (_, i) => (
          <span key={`pad-${i}`} />
        ))}
        {items.map(item => (
          <Button
            key={item.id}
            size="compact"
            disabled={item.date < todayKey}
            aria-pressed={day?.date === item.date}
            aria-label={`${formatDate(item.date)}, ${item.missions.length} sesiones`}
            onClick={() => setSelected(item.date)}
          >
            <strong>{Number(item.date.slice(-2))}</strong>
            <small>
              {item.date >= todayKey && item.missions.length ? item.missions.length : "·"}
            </small>
          </Button>
        ))}
      </Calendar>
      {day && day.date >= todayKey && (
        <section>
          <h3>{formatDate(day.date)}</h3>
          {day.missions.map(({ mission, game, slotId, label, duration }) => (
            <Button
              key={`${mission.id}-${slotId}`}
              fullWidth
              onClick={() => onEditMission(mission.id)}
            >
              {game.title} · {label} · {duration}
            </Button>
          ))}
          {!day.missions.length && <p>Sin sesiones programadas.</p>}
          {onCalendarChange && onRemoveCalendarChange && (
            <CalendarDayActions
              key={day.date}
              data={data}
              date={day.date}
              onChange={onCalendarChange}
              onRemove={onRemoveCalendarChange}
            />
          )}
        </section>
      )}
    </CardSurface>
  );
}
