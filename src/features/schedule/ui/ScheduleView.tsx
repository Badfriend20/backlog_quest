import { useRef, useState } from "react";
import type { QuestData } from "../../../shared/kernel/quest";
import type { CalendarChange } from "../../../shared/kernel/calendarOverrides";
import { scheduleLoad } from "../../../shared/kernel/calendarOverrides";
import { calendarIcs } from "../../../shared/kernel/calendarExport";
import { localDateKey } from "../../../shared/kernel/rotationPreferences";
import {
  generateSchedule,
  formatDate,
  getActiveSlotProfile,
} from "../../../shared/kernel/questSelectors";
import { Button, Callout, SectionHeading, Stack } from "../../../shared/ui";
import { ActiveMissionList } from "./ActiveMissionList";
import { ScheduleScope } from "./ScheduleStyles";
import { MonthlyCalendar } from "./MonthlyCalendar";
import { CalendarDayActions } from "./CalendarDayActions";
import { ScheduleDayCard } from "./ScheduleDayCard";
type Props = {
  data: QuestData;
  onEditMission(id: string): void;
  onManageContentsForMission(id: string): void;
  onAddCopyForMission(id: string): void;
  onAddPlaythroughForMission(id: string): void;
  onFinish(id: string): void;
  onCalendarChange?(change: CalendarChange): string | undefined;
  onRemoveCalendarChange?(id: string): string | undefined;
};
export function ScheduleView(props: Props) {
  const { data, onEditMission, onCalendarChange, onRemoveCalendarChange } = props;
  const [mode, setMode] = useState<"week" | "month" | "agenda">("week");
  const [start, setStart] = useState(localDateKey);
  const [selected, setSelected] = useState(localDateKey);
  const exceptionRef = useRef<HTMLDivElement>(null);
  const date = new Date(start + "T12:00:00");
  const weekLength = 7 - ((date.getDay() - data.preferences.weekStartsOn + 7) % 7);
  const periodCount =
    mode === "agenda" ? Math.max(1, data.preferences.scheduleWeeks) * 7 : weekLength;
  const days = generateSchedule(data, date, periodCount).map(day => ({
    ...day,
    missions: day.missions.filter(
      item => !item.game.private || !data.preferences.hidePrivateByDefault
    ),
  }));
  const load = scheduleLoad(days);
  const profile = getActiveSlotProfile(data);
  function move(amount: number) {
    const next = new Date(date);
    next.setDate(next.getDate() + amount);
    const key = localDateKey(next);
    setStart(key < localDateKey() ? localDateKey() : key);
    setSelected(key < localDateKey() ? localDateKey() : key);
  }
  function download() {
    const count = periodCount;
    const blob = new Blob([calendarIcs(data, date, count)], {
      type: "text/calendar;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "backlog-quest-plan.ics";
    link.click();
    URL.revokeObjectURL(url);
  }
  return (
    <ScheduleScope>
      <Stack $space="xl">
        <Callout>
          <strong>
            Franjas activas: {profile.slots[0].label} / {profile.slots[1].label}
          </strong>
          <p>
            El plan proyecta reglas de misión activas. Las excepciones cambian una sesión puntual,
            no la recurrencia. Las fechas pasadas no se reconstruyen.
          </p>
        </Callout>
        <ActiveMissionList {...props} />
        <SectionHeading>
          <div>
            <Button aria-pressed={mode === "week"} onClick={() => setMode("week")}>
              Vista semanal
            </Button>{" "}
            <Button aria-pressed={mode === "month"} onClick={() => setMode("month")}>
              Vista mensual
            </Button>{" "}
            <Button aria-pressed={mode === "agenda"} onClick={() => setMode("agenda")}>
              Agenda
            </Button>
          </div>
        </SectionHeading>
        {mode === "month" ? (
          <MonthlyCalendar
            data={data}
            onEditMission={onEditMission}
            onCalendarChange={onCalendarChange}
            onRemoveCalendarChange={onRemoveCalendarChange}
          />
        ) : (
          <>
            <SectionHeading>
              <Button
                disabled={start <= localDateKey()}
                onClick={() => move(mode === "agenda" ? -periodCount : -7)}
              >
                Anterior
              </Button>
              <Button
                onClick={() => {
                  setStart(localDateKey());
                  setSelected(localDateKey());
                }}
              >
                Hoy
              </Button>
              <Button onClick={() => move(mode === "agenda" ? periodCount : weekLength)}>
                Siguiente
              </Button>
              <label>
                Desde
                <input
                  type="date"
                  min={localDateKey()}
                  value={start}
                  onChange={e => {
                    if (e.target.value >= localDateKey()) {
                      setStart(e.target.value);
                      setSelected(e.target.value);
                    }
                  }}
                />
              </label>
              <Button onClick={download}>Exportar calendario ICS</Button>
            </SectionHeading>
            <h2>
              {formatDate(days[0].date)} – {formatDate(days.at(-1)!.date)}
            </h2>
            <p>
              Carga estimada del periodo: {load.min}–{load.max} min
            </p>
            <div ref={exceptionRef}>
              {onCalendarChange && onRemoveCalendarChange && (
                <CalendarDayActions
                  key={selected}
                  data={data}
                  date={selected}
                  onChange={onCalendarChange}
                  onRemove={onRemoveCalendarChange}
                />
              )}
            </div>
            <div className={mode === "agenda" ? "schedule-grid agenda-list" : "schedule-grid"}>
              {days.map(day => (
                <ScheduleDayCard
                  key={day.id}
                  data={data}
                  day={day}
                  selected={selected === day.date}
                  onSelect={() => {
                    setSelected(day.date);
                    exceptionRef.current?.scrollIntoView({ block: "start" });
                  }}
                  onEditMission={props.onEditMission}
                  onFinish={props.onFinish}
                  onManageContentsForMission={props.onManageContentsForMission}
                  onAddCopyForMission={props.onAddCopyForMission}
                  onAddPlaythroughForMission={props.onAddPlaythroughForMission}
                />
              ))}
            </div>
          </>
        )}
      </Stack>
    </ScheduleScope>
  );
}
