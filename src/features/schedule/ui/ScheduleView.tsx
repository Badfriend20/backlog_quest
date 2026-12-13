import type { QuestData } from "../../../shared/kernel/quest";
import type { CalendarChange } from "../../../shared/kernel/calendarOverrides";
import { scheduleLoad } from "../../../shared/kernel/calendarOverrides";
import { calendarIcs } from "../../../shared/kernel/calendarExport";
import { localDateKey } from "../../../shared/kernel/rotationPreferences";
import { generateSchedule, formatDate } from "../../../shared/kernel/questSelectors";
import { Button, CardSurface, EntityThumbnail, Icon } from "../../../shared/ui";
import { CalendarDayActions } from "./CalendarDayActions";
import { ScheduleScope } from "./ScheduleStyles";

type Props = {
  data: QuestData;
  selectedDate: string;
  onDateChange(date: string): void;
  onEditMission(id: string): void;
  onOpenMissions(): void;
  onCalendarChange?(change: CalendarChange): string | undefined;
  onRemoveCalendarChange?(id: string): string | undefined;
};

function durationLabel(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return (
    [hours && `${hours} h`, remainder && `${remainder} min`].filter(Boolean).join(" ") || "0 min"
  );
}

function loadLabel(min: number, max: number) {
  return min === max ? durationLabel(min) : `${durationLabel(min)} a ${durationLabel(max)}`;
}

export function ScheduleView({
  data,
  selectedDate,
  onDateChange,
  onEditMission,
  onOpenMissions,
  onCalendarChange,
  onRemoveCalendarChange,
}: Props) {
  const today = localDateKey();
  const selected = selectedDate < today ? today : selectedDate;
  const date = new Date(selected + "T12:00:00");
  const month = new Date(date.getFullYear(), date.getMonth(), 1, 12);
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const items = generateSchedule(data, month, days).map(day => ({
    ...day,
    missions: day.missions.filter(
      item => !item.game.private || !data.preferences.hidePrivateByDefault
    ),
  }));
  const future = items.filter(item => item.date >= today);
  const day = future.find(item => item.date === selected) ?? future[0];
  const offset = (month.getDay() - data.preferences.weekStartsOn + 7) % 7;
  const monthLoad = scheduleLoad(future);
  const dayLoad = scheduleLoad([day]);
  const sessions = future.reduce((count, item) => count + item.missions.length, 0);
  const monthTitle = month.toLocaleDateString("es-MX", { month: "long", year: "numeric" });

  function move(amount: number) {
    const next = localDateKey(new Date(month.getFullYear(), month.getMonth() + amount, 1, 12));
    onDateChange(next < today ? today : next);
  }

  function download() {
    const start = new Date(future[0].date + "T12:00:00");
    const url = URL.createObjectURL(
      new Blob([calendarIcs(data, start, future.length)], { type: "text/calendar;charset=utf-8" })
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "backlog-quest-mes.ics";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <ScheduleScope>
      <div className="plan-layout">
        <CardSurface className="plan-calendar-surface">
          <section className="plan-toolbar" aria-label="Navegación del calendario">
            <Button
              aria-label="Anterior"
              disabled={localDateKey(month) <= today}
              onClick={() => move(-1)}
            >
              <Icon name="left" />
            </Button>
            <h2 aria-live="polite">{monthTitle}</h2>
            <Button aria-label="Siguiente" onClick={() => move(1)}>
              <Icon name="right" />
            </Button>
          </section>
          <section className="plan-calendar-grid" aria-label={monthTitle}>
            {Array.from({ length: 7 }, (_, i) => (
              <span className="plan-weekday" key={i}>
                {
                  ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"][
                    (i + data.preferences.weekStartsOn) % 7
                  ]
                }
              </span>
            ))}
            {Array.from({ length: offset }, (_, i) => (
              <span key={`pad-${i}`} aria-hidden="true" />
            ))}
            {items.map(item => {
              const past = item.date < today;
              const count = past ? 0 : item.missions.length;
              const dayLabel = past ? "fecha pasada" : `${count} sesiones`;
              return (
                <Button
                  key={item.id}
                  size="compact"
                  disabled={past}
                  aria-current={item.date === today ? "date" : undefined}
                  aria-pressed={day.date === item.date}
                  aria-label={`${formatDate(item.date)}, ${dayLabel}`}
                  data-scheduled={count > 0}
                  onClick={() => onDateChange(item.date)}
                >
                  <strong>{Number(item.date.slice(-2))}</strong>
                  {count > 0 ? (
                    <span className="plan-day-count">{count}</span>
                  ) : (
                    <span className="plan-empty-dot" aria-hidden="true">
                      ·
                    </span>
                  )}
                </Button>
              );
            })}
          </section>
          <div className="plan-calendar-summary">
            <div>
              <strong>
                {sessions} {sessions === 1 ? "sesión" : "sesiones"}
              </strong>
              <small>Carga estimada del mes: {loadLabel(monthLoad.min, monthLoad.max)}</small>
            </div>
            <Button
              variant="text"
              size="compact"
              aria-label="Exportar calendario ICS"
              onClick={download}
            >
              Exportar ICS
            </Button>
          </div>
        </CardSurface>

        <CardSurface className="plan-day-detail">
          <div className="plan-day-heading">
            <div>
              <h2>
                {day.day}, {formatDate(day.date)}
              </h2>
              <small>
                {day.date === today ? "Hoy · " : ""}
                {loadLabel(dayLoad.min, dayLoad.max)} estimados
              </small>
            </div>
          </div>
          {day.missions.map(({ mission, game, slotId, label, duration, overrideId }) => (
            <Button
              className="plan-session"
              key={`${mission.id}-${slotId}`}
              onClick={() => onEditMission(mission.id)}
            >
              <span>
                <small>
                  {label}
                  {overrideId ? " · Excepción" : ""}
                </small>
                <strong>
                  <EntityThumbnail src={game.cover} label={game.title} />
                </strong>
                <small>{duration}</small>
              </span>
              <Icon name="right" size={16} />
            </Button>
          ))}
          {!day.missions.length && (
            <p className="plan-empty-day">Sin sesiones programadas para este día.</p>
          )}
          {onCalendarChange && onRemoveCalendarChange && (
            <details className="plan-exceptions" key={day.date}>
              <summary>
                Modificar este día <Icon name="down" size={16} />
              </summary>
              <p>Agrega, mueve u omite una sesión sin cambiar su programación habitual.</p>
              <CalendarDayActions
                data={data}
                date={day.date}
                onChange={onCalendarChange}
                onRemove={onRemoveCalendarChange}
              />
            </details>
          )}
        </CardSurface>
        <div className="plan-footer">
          <small>El calendario muestra sesiones previstas, no tiempo de juego registrado.</small>
          <Button variant="text" onClick={onOpenMissions}>
            Ir a misiones en Inicio <Icon name="right" size={16} />
          </Button>
        </div>
      </div>
    </ScheduleScope>
  );
}
