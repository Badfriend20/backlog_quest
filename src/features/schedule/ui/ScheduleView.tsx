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
import { SegmentedControl } from "../../../shared/ui";
import { PlanToolbar } from "./PlanToolbar";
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
  const exceptionRef = useRef<HTMLDetailsElement>(null);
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
      <div className="plan-layout">
        <div className="plan-mode">
          <SegmentedControl<"week" | "month" | "agenda">
            label="Vista del calendario"
            value={mode}
            options={[
              { value: "week", label: "Semanal" },
              { value: "month", label: "Mensual" },
              { value: "agenda", label: "Agenda" },
            ]}
            onChange={setMode}
          />
        </div>
        {mode === "month" ? (
          <>
            <MonthlyCalendar
              data={data}
              onEditMission={onEditMission}
              onCalendarChange={onCalendarChange}
              onRemoveCalendarChange={onRemoveCalendarChange}
            />
            <ActiveMissionList {...props} />
          </>
        ) : (
          <>
            <PlanToolbar
              title={`${formatDate(days[0].date)} – ${formatDate(days.at(-1)!.date)}`}
              loadLabel={`Carga estimada del periodo: ${load.min}–${load.max} min`}
              previousDisabled={start <= localDateKey()}
              onPrevious={() => move(mode === "agenda" ? -periodCount : -7)}
              onNext={() => move(mode === "agenda" ? periodCount : weekLength)}
              onToday={() => {
                setStart(localDateKey());
                setSelected(localDateKey());
              }}
              onExport={download}
              exportLabel="Exportar calendario ICS"
              date={start}
              onDate={value => {
                if (value >= localDateKey()) {
                  setStart(value);
                  setSelected(value);
                }
              }}
            />
            <ActiveMissionList {...props} />
            <details className="plan-exceptions" ref={exceptionRef}>
              <summary>Gestionar excepciones · {formatDate(selected)}</summary>
              {onCalendarChange && onRemoveCalendarChange && (
                <CalendarDayActions
                  key={selected}
                  data={data}
                  date={selected}
                  onChange={onCalendarChange}
                  onRemove={onRemoveCalendarChange}
                />
              )}
            </details>
            <div className={mode === "agenda" ? "schedule-grid agenda-list" : "schedule-grid"}>
              {days.map(day => (
                <ScheduleDayCard
                  key={day.id}
                  data={data}
                  day={day}
                  selected={selected === day.date}
                  onSelect={() => {
                    setSelected(day.date);
                    if (exceptionRef.current) {
                      exceptionRef.current.open = true;
                      exceptionRef.current.scrollIntoView({ block: "start" });
                    }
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
        <details className="plan-help">
          <summary>Cómo funciona el plan</summary>
          <p>
            Franjas activas: {profile.slots[0].label} / {profile.slots[1].label}.
          </p>
          <p>
            El plan proyecta reglas de misión activas. Las excepciones cambian una sesión puntual,
            no la recurrencia. Las fechas pasadas no se reconstruyen.
          </p>
        </details>
      </div>
    </ScheduleScope>
  );
}
