import { useMemo, useState } from "react";
import type { QuestData } from "../../../shared/kernel/quest";
import { Button, Callout, SectionHeading, Stack } from "../../../shared/ui";
import {
  formatDate,
  generateSchedule,
  getActiveSlotProfile,
  getWeekLabel,
  missionLinkState,
} from "../../../shared/kernel/questSelectors";
import { MissionLinkActions } from "../../missions";
import { ActiveMissionList } from "./ActiveMissionList";
import { ScheduleScope } from "./ScheduleStyles";

export function ScheduleView({
  data,
  onEditMission,
  onManageContentsForMission,
  onAddCopyForMission,
  onAddPlaythroughForMission,
  onFinish,
}: {
  data: QuestData;
  onEditMission: (missionId: string) => void;
  onManageContentsForMission: (missionId: string) => void;
  onAddCopyForMission: (missionId: string) => void;
  onAddPlaythroughForMission: (missionId: string) => void;
  onFinish: (missionId: string) => void;
}) {
  const [weekIndex, setWeekIndex] = useState(0);
  const [allWeeks, setAllWeeks] = useState(false);
  const [monthly, setMonthly] = useState(false);
  const generated = useMemo(() => generateSchedule(data), [data]);
  const grouped = useMemo(() => {
    const result = new Map<string, typeof generated>();
    generated.forEach(item => {
      const week = getWeekLabel(new Date(`${item.date}T12:00:00`), data.preferences.weekStartsOn);
      result.set(week, [...(result.get(week) ?? []), item]);
    });
    return [...result.entries()];
  }, [data.preferences.weekStartsOn, generated]);
  const profile = getActiveSlotProfile(data);
  const months = [...new Set(generated.map(item => item.date.slice(0, 7)))];
  return (
    <ScheduleScope>
      <Stack $space="xl">
        <Callout>
          <strong>
            Franjas activas: {profile.slots[0].label} / {profile.slots[1].label}
          </strong>
          <p>
            El plan se genera desde reglas de misión. Terminar, pausar o aplazar elimina
            automáticamente sus sesiones futuras.
          </p>
        </Callout>
        <ActiveMissionList
          data={data}
          onEditMission={onEditMission}
          onManageContentsForMission={onManageContentsForMission}
          onAddCopyForMission={onAddCopyForMission}
          onAddPlaythroughForMission={onAddPlaythroughForMission}
          onFinish={onFinish}
        />
        <Button aria-pressed={monthly} onClick={() => setMonthly(value => !value)}>
          {monthly ? "Vista semanal" : "Vista mensual"}
        </Button>
        {monthly && (
          <div>
            {months.map(month => (
              <section key={month}>
                <h2>
                  {new Date(`${month}-01T12:00:00`).toLocaleDateString("es", {
                    month: "long",
                    year: "numeric",
                  })}
                </h2>
                <div className="schedule-grid">
                  {generated
                    .filter(item => item.date.startsWith(month))
                    .map(item => (
                      <article className="schedule-card" key={item.id}>
                        <strong>{formatDate(item.date)}</strong>
                        {item.missions.map(({ mission, game, slotId }) => (
                          <Button
                            key={`${mission.id}-${slotId}`}
                            onClick={() => onEditMission(mission.id)}
                          >
                            {game.title}
                          </Button>
                        ))}
                        {!item.missions.length && <small>Sin sesiones</small>}
                      </article>
                    ))}
                </div>
              </section>
            ))}
          </div>
        )}
        {!monthly && (
          <>
            <SectionHeading>
              <Button
                disabled={weekIndex === 0 || allWeeks}
                onClick={() => setWeekIndex(index => Math.max(0, index - 1))}
              >
                Anterior
              </Button>
              <Button
                onClick={() => {
                  setWeekIndex(0);
                  setAllWeeks(false);
                }}
              >
                Esta semana
              </Button>
              <Button
                disabled={weekIndex >= grouped.length - 1 || allWeeks}
                onClick={() => setWeekIndex(index => index + 1)}
              >
                Siguiente
              </Button>
              <Button onClick={() => setAllWeeks(value => !value)}>
                {allWeeks ? "Una semana" : "Todas"}
              </Button>
            </SectionHeading>
            {(allWeeks
              ? grouped
              : grouped.slice(
                  Math.min(weekIndex, Math.max(0, grouped.length - 1)),
                  Math.min(weekIndex, Math.max(0, grouped.length - 1)) + 1
                )
            ).map(([week, items]) => (
              <section key={week}>
                <SectionHeading>
                  <h2>{week}</h2>
                </SectionHeading>
                <div className="schedule-grid">
                  {items.map(item => (
                    <article className="schedule-card" key={item.id}>
                      <div className="schedule-date">
                        <strong>{item.day}</strong>
                        <span>{formatDate(item.date)}</span>
                      </div>
                      {item.missions.length ? (
                        item.missions.map(({ mission, game, slotId, label, duration }) => {
                          const links = missionLinkState(data, mission);
                          return (
                            <article
                              className={
                                links.complete
                                  ? "schedule-mission"
                                  : "schedule-mission mission-alert"
                              }
                              key={`${mission.id}-${slotId}`}
                            >
                              <button
                                type="button"
                                className="schedule-mission-open"
                                onClick={() => onEditMission(mission.id)}
                              >
                                <span>{label}</span>
                                <strong>{game.title}</strong>
                                <small>
                                  {mission.activeDevice} · {duration}
                                </small>
                              </button>
                              <MissionLinkActions
                                hasContent={links.hasContent}
                                hasCopy={links.hasCopy}
                                hasPlaythrough={links.hasPlaythrough}
                                canCreatePlaythrough={
                                  game.copies.length > 0 && game.contents.length > 0
                                }
                                onManageContents={() => onManageContentsForMission(mission.id)}
                                onAddCopy={() => onAddCopyForMission(mission.id)}
                                onAddPlaythrough={() => onAddPlaythroughForMission(mission.id)}
                              />
                              <button
                                type="button"
                                className="schedule-mission-finish"
                                onClick={() => onFinish(mission.id)}
                              >
                                Terminar misión
                              </button>
                            </article>
                          );
                        })
                      ) : (
                        <div className="schedule-rest">
                          <span>Descanso</span>
                          <small>Sin sesiones programadas.</small>
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              </section>
            ))}
          </>
        )}
      </Stack>
    </ScheduleScope>
  );
}
