import { describe, expect, it } from "vitest";
import type { Activity, QuestData, QueueItem } from "../../../shared/kernel/quest";
import { createBacklogFixture } from "../../../shared/testing/backlogFixture";
import {
  DEFAULT_ROTATION_WEIGHTS,
  normalizeRotationWeights,
} from "../../../shared/kernel/rotationPreferences";
import { buildRotationPlan } from "./rotation";

const RECENT_DAY = "2026-06-14";
const REFERENCE_DATE = "2026-06-15T12:00:00.000Z";
const PRIMARY_DEVICE_ID = "device-primary";
const SECONDARY_DEVICE_ID = "device-secondary";

function candidate(
  id: string,
  title: string,
  priority: string,
  position: number,
  deviceId = SECONDARY_DEVICE_ID
): { game: Activity; item: QueueItem } {
  const fixture = createBacklogFixture();
  const game: Activity = {
    ...structuredClone(fixture.games[1]),
    id,
    title,
    priority,
    playthroughs: [],
    dependencies: [],
    availableFrom: null,
  };
  game.copies[0].deviceIds =
    deviceId && fixture.platforms.some(device => device.id === deviceId) ? [deviceId] : [];
  const item: QueueItem = {
    ...structuredClone(fixture.queue[1]),
    gameId: id,
    position,
    state: "queued",
    preferredDeviceId: deviceId,
    preferredDevice:
      fixture.platforms.find(device => device.id === deviceId)?.name ?? "Por confirmar",
    availableFrom: null,
    pinned: false,
    pinnedPosition: null,
  };
  return { game, item };
}

function withCandidates(...entries: Array<{ game: Activity; item: QueueItem }>): QuestData {
  const fixture = createBacklogFixture();
  return {
    ...fixture,
    games: entries.map(entry => entry.game),
    queue: entries.map(entry => entry.item),
    missions: [],
    scheduleRules: [],
    activityLog: [],
  };
}

describe("buildRotationPlan", () => {
  it("conserva los pesos históricos y la suma de factores cuando no hay personalización", () => {
    const data = withCandidates(candidate("a", "A", "Alta", 1), candidate("b", "B", "Media", 2));
    const base = buildRotationPlan(data, { referenceDate: REFERENCE_DATE });
    expect(
      buildRotationPlan(data, { referenceDate: REFERENCE_DATE, weights: DEFAULT_ROTATION_WEIGHTS })
    ).toEqual(base);
    const weighted = buildRotationPlan(data, {
      referenceDate: REFERENCE_DATE,
      weights: {
        priority: 0.7,
        manualOrder: 2,
        rotationDebt: 0.3,
        devicePriority: 0,
        activeDevicePenalty: 0.8,
        diversityAdjustment: 1.1,
      },
    });
    for (const { score, breakdown: b } of weighted.candidates)
      expect(score).toBeCloseTo(
        b.priority +
          b.manualOrder +
          b.rotationDebt +
          b.devicePriority -
          b.activeDevicePenalty +
          b.diversityAdjustment,
        2
      );
    expect(data.preferences.rotationWeights).toBeUndefined();
  });
  it("simula una fecha y un subconjunto sin modificar orden ni preferencias", () => {
    const future = candidate("future", "Futuro", "S", 1);
    future.item.availableFrom = "2026-06-16";
    const data = withCandidates(future, candidate("other", "Otro", "Media", 2));
    const before = structuredClone(data);
    expect(
      buildRotationPlan(data, { referenceDate: REFERENCE_DATE, eligibleIds: new Set(["future"]) })
        .candidates
    ).toHaveLength(0);
    expect(
      buildRotationPlan(data, {
        referenceDate: "2026-06-17T12:00:00",
        eligibleIds: new Set(["future"]),
        weights: { priority: 3 },
      }).candidates[0].game.id
    ).toBe("future");
    expect(data).toEqual(before);
  });
  it("desactiva diversidad con multiplicador cero sin cambiar orden manual", () => {
    const data = withCandidates(
      candidate("one", "Uno", "Media", 1, PRIMARY_DEVICE_ID),
      candidate("two", "Dos", "Media", 2, PRIMARY_DEVICE_ID),
      candidate("three", "Tres", "Media", 3, PRIMARY_DEVICE_ID),
      candidate("four", "Cuatro", "Media", 4, SECONDARY_DEVICE_ID)
    );
    const plan = buildRotationPlan(data, {
      referenceDate: REFERENCE_DATE,
      weights: { diversityAdjustment: 0 },
    });
    expect(plan.candidates.slice(0, 3).map(item => item.deviceId)).toEqual([
      PRIMARY_DEVICE_ID,
      PRIMARY_DEVICE_ID,
      PRIMARY_DEVICE_ID,
    ]);
    expect(plan.candidates.every(item => item.breakdown.diversityAdjustment === 0)).toBe(true);
    expect(data.queue.map(item => item.position)).toEqual([1, 2, 3, 4]);
  });
  it("normaliza los límites de pesos", () => {
    expect(
      normalizeRotationWeights({ priority: 99, manualOrder: -1, rotationDebt: NaN })
    ).toMatchObject({ priority: 3, manualOrder: 0, rotationDebt: 1 });
  });
  it("respeta la prioridad cuando el resto de factores es equivalente", () => {
    const medium = candidate("medium", "Prioridad media", "Media", 1);
    const top = candidate("top", "Prioridad S", "S", 1);
    const data = withCandidates(medium, top);

    const plan = buildRotationPlan(data, { referenceDate: REFERENCE_DATE });

    expect(plan.candidates.map(entry => entry.game.id)).toEqual(["top", "medium"]);
    expect(plan.candidates[0].breakdown.priority).toBe(40);
  });

  it("mantiene la influencia de la posición manual", () => {
    const later = candidate("later", "Más tarde", "Media", 8);
    const first = candidate("first", "Primero", "Media", 1);

    const plan = buildRotationPlan(withCandidates(later, first), {
      referenceDate: REFERENCE_DATE,
    });

    expect(plan.candidates.map(entry => entry.game.id)).toEqual(["first", "later"]);
    expect(plan.candidates[0].breakdown.manualOrder).toBeGreaterThan(
      plan.candidates[1].breakdown.manualOrder
    );
  });

  it.each([
    "active",
    "blocked",
    "wishlist",
    "archived",
    "low-interest",
    "replay-later",
    "paused",
    "deferred",
  ] as const)("excluye el estado %s", state => {
    const entry = candidate(state, state, "S", 1);
    entry.item.state = state;

    expect(
      buildRotationPlan(withCandidates(entry), { referenceDate: REFERENCE_DATE }).candidates
    ).toEqual([]);
  });

  it("excluye actividades cuya disponibilidad todavía está en el futuro", () => {
    const entry = candidate("future", "Futuro", "S", 1);
    entry.item.availableFrom = "2026-06-16";

    expect(
      buildRotationPlan(withCandidates(entry), { referenceDate: REFERENCE_DATE }).candidates
    ).toEqual([]);
  });

  it("considera actividades disponibles desde la fecha actual", () => {
    const entry = candidate("today", "Disponible hoy", "Media", 1);
    entry.game.availableFrom = "2026-06-15";

    expect(
      buildRotationPlan(withCandidates(entry), { referenceDate: REFERENCE_DATE }).candidates[0].game
        .id
    ).toBe("today");
  });

  it("no recomienda actividades con dependencias pendientes", () => {
    const dependency = candidate("dependency", "Dependencia", "Baja", 2);
    dependency.game.status = "Disponible";
    dependency.item.state = "archived";
    const dependent = candidate("dependent", "Dependiente", "S", 1);
    dependent.game.dependencies = [dependency.game.id];

    expect(
      buildRotationPlan(withCandidates(dependent, dependency), {
        referenceDate: REFERENCE_DATE,
      }).candidates
    ).toEqual([]);
  });

  it("respeta los dispositivos desactivados", () => {
    const entry = candidate("inactive-device", "Sin recurso disponible", "S", 1);
    const data = withCandidates(entry);
    data.platforms = data.platforms.map(device =>
      device.id === entry.item.preferredDeviceId ? { ...device, active: false } : device
    );

    expect(buildRotationPlan(data, { referenceDate: REFERENCE_DATE }).candidates).toEqual([]);
  });

  it("tolera un preferredDeviceId inexistente o vacío", () => {
    const missing = candidate("missing", "ID inexistente", "Media", 1, "missing-device");
    const empty = candidate("empty", "Sin ID", "Media", 2, "");

    expect(() =>
      buildRotationPlan(withCandidates(missing, empty), { referenceDate: REFERENCE_DATE })
    ).not.toThrow();
    expect(
      buildRotationPlan(withCandidates(missing, empty), { referenceDate: REFERENCE_DATE })
        .candidates
    ).toHaveLength(2);
  });

  it("es determinista con fecha inyectada y no muta QuestData", () => {
    const data = withCandidates(
      candidate("one", "Uno", "Alta", 1),
      candidate("two", "Dos", "Media", 2)
    );
    const original = structuredClone(data);

    const first = buildRotationPlan(data, { referenceDate: REFERENCE_DATE });
    const second = buildRotationPlan(data, { referenceDate: REFERENCE_DATE });

    expect(first).toEqual(second);
    expect(first.generatedAt).toBe(REFERENCE_DATE);
    expect(data).toEqual(original);
  });

  it("aumenta la deuda para un dispositivo que lleva más tiempo sin utilizarse", () => {
    const recent = candidate("recent", "Uso reciente", "Media", 1, PRIMARY_DEVICE_ID);
    const stale = candidate("stale", "Uso antiguo", "Media", 1, SECONDARY_DEVICE_ID);
    const journeyTemplate = createBacklogFixture().games[0].playthroughs[0];
    recent.game.playthroughs = [
      {
        ...journeyTemplate,
        execution: undefined,
        id: "journey-recent",
        deviceId: PRIMARY_DEVICE_ID,
        finishedAt: RECENT_DAY,
        status: "Terminado",
      },
    ];
    stale.game.playthroughs = [
      {
        ...journeyTemplate,
        execution: undefined,
        id: "journey-stale",
        deviceId: SECONDARY_DEVICE_ID,
        finishedAt: "2026-05-26",
        status: "Terminado",
      },
    ];

    const plan = buildRotationPlan(withCandidates(recent, stale), {
      referenceDate: REFERENCE_DATE,
    });
    const debts = Object.fromEntries(
      plan.candidates.map(entry => [entry.game.id, entry.breakdown.rotationDebt])
    );

    expect(debts.stale).toBeGreaterThan(debts.recent);
  });

  it("aumenta la deuda cuando varias terminaciones recientes fueron de otros dispositivos", () => {
    const primary = candidate("primary", "Principal", "Media", 1, PRIMARY_DEVICE_ID);
    const secondary = candidate("secondary", "Secundario", "Media", 2, SECONDARY_DEVICE_ID);
    const data = withCandidates(primary, secondary);
    const journeyTemplate = createBacklogFixture().games[0].playthroughs[0];
    primary.game.playthroughs = [
      {
        ...journeyTemplate,
        execution: undefined,
        id: "journey-primary",
        deviceId: PRIMARY_DEVICE_ID,
        finishedAt: "2026-06-11",
        status: "Terminado",
      },
    ];
    secondary.game.playthroughs = [12, 13, 14].map(day => ({
      ...journeyTemplate,
      execution: undefined,
      id: "journey-secondary-" + day,
      deviceId: SECONDARY_DEVICE_ID,
      finishedAt: "2026-06-" + day,
      status: "Terminado",
    }));

    const plan = buildRotationPlan(data, { referenceDate: REFERENCE_DATE });
    const debts = Object.fromEntries(
      plan.candidates.map(entry => [entry.game.id, entry.breakdown.rotationDebt])
    );

    expect(debts.primary).toBeGreaterThan(debts.secondary);
  });

  it("propone una copia alternativa vinculada a un dispositivo rezagado sin cambiar la preferencia", () => {
    const entry = candidate("multi", "Multiplataforma", "Media", 1, PRIMARY_DEVICE_ID);
    const copy = entry.game.copies[0];
    entry.game.copies.push({ ...copy, id: "other-copy", deviceIds: [SECONDARY_DEVICE_ID] });
    const data = withCandidates(entry);
    const active = createBacklogFixture().games[0].playthroughs[0];
    entry.game.playthroughs = [
      {
        ...active,
        startedAt: RECENT_DAY,
        execution: { ...active.execution!, startedOn: RECENT_DAY },
      },
    ];
    const before = structuredClone(data);
    const options = { referenceDate: REFERENCE_DATE };
    const plan = buildRotationPlan(data, options);
    expect(plan.candidates).toHaveLength(1);
    expect(plan.candidates[0]).toMatchObject({
      copyId: "other-copy",
      deviceId: SECONDARY_DEVICE_ID,
    });
    expect(plan.candidates[0].lastUsedOn).toBeUndefined();
    expect(
      buildRotationPlan(data, { ...options, resourceId: PRIMARY_DEVICE_ID }).candidates[0]
    ).toMatchObject({ copyId: copy.id, deviceId: PRIMARY_DEVICE_ID, lastUsedOn: RECENT_DAY });
    expect(data).toEqual(before);
  });

  it("no considera una planificación ni un evento futuro como uso del dispositivo", () => {
    const entry = candidate("planned", "Plan", "Media", 1);
    const data = withCandidates(entry);
    const active = createBacklogFixture().games[0].playthroughs[0];
    entry.game.playthroughs = [
      {
        ...active,
        execution: {
          id: "planned",
          ordinal: 1,
          state: "planned",
          scope: { kind: "activity" },
          context: { resourceId: SECONDARY_DEVICE_ID },
          previousContexts: [],
        },
      },
      {
        ...active,
        id: "future",
        execution: {
          ...active.execution!,
          context: { resourceId: SECONDARY_DEVICE_ID },
          startedOn: "2026-06-17",
        },
      },
    ];
    const plan = buildRotationPlan(data, { referenceDate: REFERENCE_DATE });
    expect(plan.candidates[0].lastUsedOn).toBeUndefined();
    expect(plan.candidates[0].breakdown.rotationDebt).toBe(22);
  });

  it("atribuye cada contexto transferido al recurso que realmente registró", () => {
    const first = candidate("first", "Original", "Media", 1, PRIMARY_DEVICE_ID);
    const second = candidate("second", "Actual", "Media", 2, SECONDARY_DEVICE_ID);
    const data = withCandidates(first, second);
    const active = createBacklogFixture().games[0].playthroughs[0];
    first.game.playthroughs = [
      {
        ...active,
        execution: {
          ...active.execution!,
          startedOn: "2026-06-01",
          context: { resourceId: SECONDARY_DEVICE_ID },
          previousContexts: [
            {
              context: { resourceId: PRIMARY_DEVICE_ID },
              endedOn: "2026-06-13",
              snapshot: { scopeTitle: "Campaña" },
            },
          ],
        },
      },
    ];
    const options = { referenceDate: REFERENCE_DATE };
    const plan = buildRotationPlan(data, options);
    expect(plan.candidates.map(c => c.lastUsedOn)).toEqual(["2026-06-13", "2026-06-13"]);
    expect(
      buildRotationPlan(data, { referenceDate: "2026-06-10" }).candidates.find(
        c => c.deviceId === PRIMARY_DEVICE_ID
      )?.lastUsedOn
    ).toBe("2026-06-01");
    expect(
      buildRotationPlan(data, { referenceDate: "2026-06-10" }).candidates.find(
        c => c.deviceId === SECONDARY_DEVICE_ID
      )?.lastUsedOn
    ).toBeUndefined();
  });

  it("excluye copias retiradas, canales incompatibles y recursos inactivos; usa la alternativa válida", () => {
    const entry = candidate("multi", "Multi", "Media", 1, PRIMARY_DEVICE_ID);
    const copy = entry.game.copies[0];
    entry.game.copies.push(
      { ...copy, id: "retired", retired: true, deviceIds: [SECONDARY_DEVICE_ID] },
      { ...copy, id: "valid", platformId: "platform-steam", deviceIds: [SECONDARY_DEVICE_ID] }
    );
    const data = withCandidates(entry);
    data.platforms[0].active = false;
    const options = { referenceDate: REFERENCE_DATE };
    expect(buildRotationPlan(data, options).candidates[0]).toMatchObject({
      copyId: "valid",
      deviceId: SECONDARY_DEVICE_ID,
    });
    data.catalogs.platforms[0].compatibleResourceIds = [PRIMARY_DEVICE_ID];
    expect(buildRotationPlan(data, options).candidates).toEqual([]);
  });

  it("respeta la preferencia si las alternativas tienen la misma puntuación", () => {
    const entry = candidate("multi", "Multi", "Media", 1, PRIMARY_DEVICE_ID);
    entry.game.copies[0].deviceIds = [SECONDARY_DEVICE_ID, PRIMARY_DEVICE_ID];
    const data = withCandidates(entry);
    const result = buildRotationPlan(data, {
      referenceDate: REFERENCE_DATE,
      weights: { rotationDebt: 0, devicePriority: 0 },
    });
    expect(result.candidates[0].deviceId).toBe(PRIMARY_DEVICE_ID);
  });

  it("penaliza moderadamente un dispositivo con misión activa sin excluirlo", () => {
    const occupied = candidate("occupied", "Ocupado", "Media", 1, PRIMARY_DEVICE_ID);
    const free = candidate("free", "Libre", "Media", 1, SECONDARY_DEVICE_ID);
    const data = withCandidates(occupied, free);
    data.missions = [createBacklogFixture().missions[0]];

    const plan = buildRotationPlan(data, { referenceDate: REFERENCE_DATE });
    const occupiedCandidate = plan.candidates.find(entry => entry.game.id === "occupied")!;

    expect(plan.candidates.map(entry => entry.game.id)).toEqual(["free", "occupied"]);
    expect(occupiedCandidate.breakdown.activeDevicePenalty).toBeGreaterThan(0);
  });

  it("funciona sin historial y asigna una deuda inicial moderada", () => {
    const entry = candidate("new-device", "Sin historial", "Media", 1);

    const result = buildRotationPlan(withCandidates(entry), { referenceDate: REFERENCE_DATE });

    expect(result.candidates[0].breakdown.rotationDebt).toBeGreaterThan(0);
    expect(result.candidates[0].breakdown.rotationDebt).toBeLessThan(50);
  });

  it("evita tres recomendaciones consecutivas del mismo dispositivo cuando hay alternativa", () => {
    const data = withCandidates(
      candidate("same-1", "Mismo 1", "Media", 1, PRIMARY_DEVICE_ID),
      candidate("same-2", "Mismo 2", "Media", 2, PRIMARY_DEVICE_ID),
      candidate("same-3", "Mismo 3", "Media", 3, PRIMARY_DEVICE_ID),
      candidate("alternative", "Alternativa", "Media", 4, SECONDARY_DEVICE_ID)
    );

    const plan = buildRotationPlan(data, { limit: 4, referenceDate: REFERENCE_DATE });

    expect(plan.candidates.slice(0, 3).map(entry => entry.deviceId)).toEqual([
      PRIMARY_DEVICE_ID,
      SECONDARY_DEVICE_ID,
      PRIMARY_DEVICE_ID,
    ]);
    expect(plan.candidates[1].game.id).toBe("alternative");
  });

  it("reparte la ventana entre dispositivos elegibles incluso cuando las repeticiones no son consecutivas", () => {
    const entries = Array.from({ length: 6 }, (_, index) =>
      candidate("primary-" + index, "Principal " + index, "Alta", index + 1, PRIMARY_DEVICE_ID)
    );
    const data = withCandidates(
      ...entries,
      candidate("alternative", "Alternativa", "Alta", 7, SECONDARY_DEVICE_ID),
      candidate("alternative-two", "Alternativa 2", "Alta", 8, SECONDARY_DEVICE_ID)
    );
    const plan = buildRotationPlan(data, {
      referenceDate: REFERENCE_DATE,
      limit: 4,
      weights: { devicePriority: 0 },
    });
    expect(plan.candidates.map(c => c.deviceId)).toEqual([
      PRIMARY_DEVICE_ID,
      SECONDARY_DEVICE_ID,
      PRIMARY_DEVICE_ID,
      SECONDARY_DEVICE_ID,
    ]);
    expect(plan.candidates[2].breakdown.diversityAdjustment).toBe(-18);
  });

  it("permite tres o más recomendaciones consecutivas si no existen alternativas", () => {
    const data = withCandidates(
      candidate("only-1", "Único 1", "Media", 1, PRIMARY_DEVICE_ID),
      candidate("only-2", "Único 2", "Media", 2, PRIMARY_DEVICE_ID),
      candidate("only-3", "Único 3", "Media", 3, PRIMARY_DEVICE_ID)
    );

    const plan = buildRotationPlan(data, { limit: 3, referenceDate: REFERENCE_DATE });

    expect(plan.candidates).toHaveLength(3);
    expect(plan.candidates.every(entry => entry.deviceId === PRIMARY_DEVICE_ID)).toBe(true);
  });

  it("no recomienda prematuramente un pinned futuro", () => {
    const pinned = candidate("future-pinned", "Fijo futuro", "S", 5);
    pinned.item.pinned = true;
    pinned.item.pinnedPosition = 5;
    pinned.item.availableFrom = "2026-10-06";

    expect(
      buildRotationPlan(withCandidates(pinned), { referenceDate: REFERENCE_DATE }).candidates
    ).toEqual([]);
  });

  it("otorga influencia fuerte a un pinned disponible sin cambiar su posición", () => {
    const normal = candidate("normal", "Normal", "Media", 1);
    const pinned = candidate("pinned", "Fijo disponible", "Baja", 5);
    pinned.item.pinned = true;
    pinned.item.pinnedPosition = 5;
    const data = withCandidates(normal, pinned);
    const originalPosition = pinned.item.position;

    const plan = buildRotationPlan(data, { referenceDate: REFERENCE_DATE });

    expect(plan.candidates[0].game.id).toBe("pinned");
    expect(data.queue.find(item => item.gameId === "pinned")?.position).toBe(originalPosition);
  });
});
