import type { QuestData, ScheduleOverride } from "./quest";
import { generateSchedule } from "./questSelectors";
import { localDateKey } from "./rotationPreferences";
const SLOT_IDS = ["first", "second", "secondary", "flexible"];
export function validCalendarDate(date: string) {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    Number.isFinite(new Date(date + "T12:00:00").getTime()) &&
    localDateKey(new Date(date + "T12:00:00")) === date
  );
}
function validDuration(min: unknown, max: unknown): boolean {
  return (
    typeof min === "number" &&
    typeof max === "number" &&
    Number.isInteger(min) &&
    Number.isInteger(max) &&
    min >= 10 &&
    max >= min &&
    max <= 600
  );
}
export function normalizeCalendarOverrides(value: unknown): ScheduleOverride[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  return value.filter((item): item is ScheduleOverride => {
    if (
      !item ||
      typeof item.id !== "string" ||
      seen.has(item.id) ||
      typeof item.missionId !== "string" ||
      typeof item.date !== "string" ||
      !validCalendarDate(item.date) ||
      !["add", "skip"].includes(item.action) ||
      typeof item.notes !== "string"
    )
      return false;
    if (item.slotId !== undefined && !SLOT_IDS.includes(item.slotId)) return false;
    if (
      (item.durationMin !== undefined || item.durationMax !== undefined) &&
      !validDuration(item.durationMin, item.durationMax)
    )
      return false;
    if (item.changeId !== undefined && typeof item.changeId !== "string") return false;
    seen.add(item.id);
    return true;
  });
}
export type CalendarChange = {
  date: string;
  missionId: string;
  action: "add" | "skip" | "move";
  sourceSlot?: string;
  targetDate?: string;
  slotId: string;
  durationMin: number;
  durationMax: number;
  notes: string;
};
export type CalendarResult = { data: QuestData; error?: string };
function requiresRecurringSkip(data: QuestData, change: CalendarChange, overrideId?: string) {
  if (!overrideId) return true;
  const skipped = data.scheduleOverrides.some(
    item =>
      item.missionId === change.missionId &&
      item.date === change.date &&
      item.action === "skip" &&
      (!item.slotId || item.slotId === change.sourceSlot)
  );
  if (skipped) return false;
  const rule = data.scheduleRules.find(item => item.missionId === change.missionId && item.enabled);
  return Boolean(
    rule?.sessions.some(
      session =>
        session.weekday === new Date(change.date + "T12:00:00").getDay() &&
        session.slotId === change.sourceSlot
    )
  );
}
export function applyCalendarChange(
  data: QuestData,
  change: CalendarChange,
  today = localDateKey()
): CalendarResult {
  const targetDate = change.targetDate ?? change.date;
  const mission = data.missions.find(
    item => item.id === change.missionId && ["active", "planned"].includes(item.status)
  );
  const game = data.games.find(item => item.id === mission?.gameId);
  if (!mission || !game || game.archived) return { data, error: "La misión no está activa." };
  if (
    !validCalendarDate(change.date) ||
    !validCalendarDate(targetDate) ||
    change.date < today ||
    targetDate < today ||
    change.date < mission.startedAt.slice(0, 10) ||
    targetDate < mission.startedAt.slice(0, 10)
  )
    return { data, error: "Selecciona fechas futuras válidas desde el inicio de la misión." };
  if (!SLOT_IDS.includes(change.slotId) || !validDuration(change.durationMin, change.durationMax))
    return { data, error: "Franja o duración inválida." };
  const source =
    change.action === "add"
      ? undefined
      : generateSchedule(data, new Date(change.date + "T12:00:00"), 1)[0].missions.find(
          item => item.mission.id === mission.id && item.slotId === change.sourceSlot
        );
  if (change.action !== "add" && !source)
    return { data, error: "La sesión original ya no existe." };
  const target = generateSchedule(data, new Date(targetDate + "T12:00:00"), 1)[0].missions;
  if (
    change.action !== "skip" &&
    target.some(
      item =>
        item.slotId === change.slotId &&
        !(
          source &&
          targetDate === change.date &&
          source.slotId === item.slotId &&
          item.mission.id === mission.id
        )
    )
  )
    return { data, error: "Esa fecha y franja ya están ocupadas." };
  const previous = data.scheduleOverrides.find(item => item.id === source?.overrideId);
  const changeId = previous?.changeId ?? crypto.randomUUID();
  const additions: ScheduleOverride[] = [];
  if (change.action !== "add" && requiresRecurringSkip(data, change, source?.overrideId))
    additions.push({
      id: crypto.randomUUID(),
      changeId,
      date: change.date,
      missionId: mission.id,
      action: "skip",
      slotId: change.sourceSlot,
      notes: change.notes,
    });
  if (change.action !== "skip")
    additions.push({
      id: crypto.randomUUID(),
      changeId,
      date: targetDate,
      missionId: mission.id,
      action: "add",
      slotId: change.slotId,
      durationMin: change.durationMin,
      durationMax: change.durationMax,
      notes: change.notes,
    });
  // Remove a one-off addition being changed; retain its original recurring skip if it was moved before.
  const overrides = data.scheduleOverrides.filter(item => item.id !== source?.overrideId);
  return {
    data: {
      ...data,
      scheduleOverrides: [...overrides, ...additions],
      meta: { ...data.meta, updatedAt: new Date().toISOString() },
    },
  };
}
function conflictKeys(data: QuestData, date: string) {
  const sessions = generateSchedule(data, new Date(date + "T12:00:00"), 1)[0].missions;
  return new Set(
    sessions.flatMap((a, index) =>
      sessions
        .slice(index + 1)
        .filter(b => a.slotId === b.slotId)
        .map(b => [a.mission.id, b.mission.id].sort().join("|") + "|" + a.slotId)
    )
  );
}
export function removeCalendarChange(data: QuestData, id: string): QuestData {
  const item = data.scheduleOverrides.find(entry => entry.id === id);
  if (!item) return data;
  const scheduleOverrides = data.scheduleOverrides.filter(entry =>
    item.changeId ? entry.changeId !== item.changeId : entry.id !== id
  );
  const next = {
    ...data,
    scheduleOverrides,
    meta: { ...data.meta, updatedAt: new Date().toISOString() },
  };
  const removed = data.scheduleOverrides.filter(entry => !scheduleOverrides.includes(entry));
  for (const date of new Set(removed.map(entry => entry.date))) {
    const before = conflictKeys(data, date);
    if ([...conflictKeys(next, date)].some(key => !before.has(key))) return data;
  }
  return next;
}
export function scheduleLoad(days: ReturnType<typeof generateSchedule>) {
  return days
    .flatMap(day => day.missions)
    .reduce(
      (total, item) => ({ min: total.min + item.durationMin, max: total.max + item.durationMax }),
      { min: 0, max: 0 }
    );
}
