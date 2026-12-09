import { describe, expect, it } from "vitest";
import { createBacklogFixture } from "../testing/backlogFixture";
import {
  applyCalendarChange,
  removeCalendarChange,
  scheduleLoad,
  normalizeCalendarOverrides,
  type CalendarChange,
} from "./calendarOverrides";
import { generateSchedule } from "./questSelectors";
import { calendarIcs } from "./calendarExport";
const DATE = "2030-02-04";
const NEXT_DATE = "2030-02-05";
function fixture() {
  const data = createBacklogFixture();
  const mission = data.missions.find(m => m.status === "active")!;
  data.scheduleRules = [
    {
      id: "rule",
      missionId: mission.id,
      sessions: [
        { weekday: 1, slotId: "first" },
        { weekday: 1, slotId: "second" },
      ],
      durationMin: 30,
      durationMax: 60,
      enabled: true,
    },
  ];
  return { data, mission };
}
function change(missionId: string, patch: Partial<CalendarChange> = {}): CalendarChange {
  return {
    date: DATE,
    missionId,
    action: "move",
    sourceSlot: "first",
    targetDate: NEXT_DATE,
    slotId: "first",
    durationMin: 45,
    durationMax: 75,
    notes: "Prueba",
    ...patch,
  };
}
const day = (data: ReturnType<typeof fixture>["data"], date = DATE) =>
  generateSchedule(data, new Date(date + "T12:00:00"), 1)[0];
describe("excepciones y exportación de calendario", () => {
  it("omite una sola franja y conserva recurrencia y otros días", () => {
    const { data, mission } = fixture();
    const result = applyCalendarChange(
      data,
      change(mission.id, { action: "skip", targetDate: DATE }),
      DATE
    );
    expect(result.error).toBeUndefined();
    expect(result.data.scheduleRules).toBe(data.scheduleRules);
    expect(day(result.data).missions.map(m => m.slotId)).toEqual(["second"]);
    expect(day(result.data, "2030-02-11").missions).toHaveLength(2);
    expect(
      day(removeCalendarChange(result.data, result.data.scheduleOverrides[0].id)).missions
    ).toHaveLength(2);
  });
  it("mueve una sesión, modifica duración y restaura todo el cambio desde cualquiera de sus fechas", () => {
    const { data, mission } = fixture();
    const result = applyCalendarChange(data, change(mission.id), DATE);
    expect(result.error).toBeUndefined();
    expect(day(result.data).missions).toHaveLength(1);
    expect(scheduleLoad([day(result.data, NEXT_DATE)])).toEqual({ min: 45, max: 75 });
    const moved = applyCalendarChange(
      result.data,
      change(mission.id, { date: NEXT_DATE, targetDate: "2030-02-06" }),
      DATE
    );
    expect(moved.error).toBeUndefined();
    expect(day(moved.data, NEXT_DATE).missions).toHaveLength(0);
    const restored = removeCalendarChange(
      moved.data,
      moved.data.scheduleOverrides.find(o => o.action === "add")!.id
    );
    expect(restored.scheduleOverrides).toEqual([]);
    expect(day(restored).missions).toHaveLength(2);
  });
  it("no restaura una excepción si otro evento puntual ocupa su franja original", () => {
    const { data, mission } = fixture();
    const moved = applyCalendarChange(data, change(mission.id), DATE).data;
    const another = { ...mission, id: "another", gameId: data.games[1].id, scheduleRuleId: null };
    moved.missions = [...moved.missions, another];
    const occupied = applyCalendarChange(
      moved,
      change(another.id, { action: "add", targetDate: DATE }),
      DATE
    );
    expect(occupied.error).toBeUndefined();
    expect(removeCalendarChange(occupied.data, moved.scheduleOverrides[0].id)).toBe(occupied.data);
  });
  it("rechaza franja ocupada y fecha inválida sin mutación", () => {
    const { data, mission } = fixture();
    const before = structuredClone(data);
    expect(
      applyCalendarChange(data, change(mission.id, { targetDate: DATE, slotId: "second" }), DATE)
        .data
    ).toBe(data);
    expect(
      applyCalendarChange(data, change(mission.id, { targetDate: "2030-02-30" }), DATE).error
    ).toBeTruthy();
    expect(data).toEqual(before);
  });
  it("agrega a misión sin recurrencia y respeta estados activos", () => {
    const { data, mission } = fixture();
    data.scheduleRules = [];
    const result = applyCalendarChange(
      data,
      change(mission.id, { action: "add", targetDate: DATE }),
      DATE
    );
    expect(result.error).toBeUndefined();
    expect(day(result.data).missions).toHaveLength(1);
    result.data.missions = result.data.missions.map(m =>
      m.id === mission.id ? { ...m, status: "paused" } : m
    );
    expect(day(result.data).missions).toHaveLength(0);
  });
  it("omite una adición heredada que superpone la regla sin reactivar la recurrencia ese día", () => {
    const { data, mission } = fixture();
    data.scheduleOverrides = [
      {
        id: "legacy",
        missionId: mission.id,
        date: DATE,
        action: "add",
        slotId: "first",
        durationMin: 45,
        durationMax: 75,
        notes: "",
      },
    ];
    const result = applyCalendarChange(
      data,
      change(mission.id, { action: "skip", targetDate: DATE }),
      DATE
    );
    expect(result.error).toBeUndefined();
    expect(day(result.data).missions.map(item => item.slotId)).toEqual(["second"]);
    expect(day(result.data, "2030-02-11").missions).toHaveLength(2);
  });
  it("conserva skip heredado de todo el día y añade con franja preferida", () => {
    const { data, mission } = fixture();
    data.scheduleOverrides = normalizeCalendarOverrides([
      { id: "skip", missionId: mission.id, date: DATE, action: "skip", notes: "anterior" },
      { id: "add", missionId: mission.id, date: NEXT_DATE, action: "add", notes: "anterior" },
    ]);
    expect(day(data).missions).toHaveLength(0);
    expect(day(data, NEXT_DATE).missions[0].slotId).toBe(mission.slotId);
  });
  it("exporta eventos de día completo sin fabricar horas, con duración y privacidad", () => {
    const { data, mission } = fixture();
    const game = data.games.find(g => g.id === mission.gameId)!;
    game.title = "Título, especial; x";
    const output = calendarIcs(
      data,
      new Date(DATE + "T12:00:00"),
      1,
      new Date("2030-02-01T00:00:00Z")
    );
    expect(output).toContain("DTSTART;VALUE=DATE:20300204");
    expect(output).toContain("DTEND;VALUE=DATE:20300205");
    expect(output).toContain("Título\\, especial\\; x");
    expect(output).toContain("30–60 min");
    expect(output).not.toContain("DTSTART;TZID");
    game.private = true;
    expect(calendarIcs(data, new Date(DATE + "T12:00:00"), 1)).not.toContain("BEGIN:VEVENT");
  });
});
