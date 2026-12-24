import { describe, expect, it } from "vitest";
import { emptyModel, type Agenda, type QuestModel } from "./model";
import {
  addAccess,
  addAccessMethod,
  addChannel,
  addContent,
  addResource,
  createActivity,
  retireAccess,
  retireContent,
  restoreAccess,
  restoreContent,
} from "./catalog";
import {
  changeJourneyContext,
  cancelPlannedJourney,
  finishJourney,
  pauseJourney,
  planJourney,
  recordPastJourney,
  recordSession,
  resumeJourney,
  setJourneyAgenda,
  startJourney,
} from "./journeys";
import {
  activityMetrics,
  moveQueueEntry,
  queueDisplayState,
  selectHistory,
  selectMissions,
  setQueuePreference,
} from "./projections";
import { allowedResources, DomainError, getActivity, getJourney } from "./rules";

const steamCopy = "steam-copy";
const switchCopy = "switch-copy";
const day = "2026-12-24";
const tomorrow = "2026-12-25";
const agenda: Agenda = {
  slots: [{ weekday: 4, slotId: "first" }],
  durationMin: 30,
  durationMax: 60,
  exceptions: [],
};

function gaming(): QuestModel {
  let model = createActivity(emptyModel(), { id: "doom", title: "DOOM Eternal" });
  model = addResource(model, { id: "ally", name: "Ally" });
  model = addResource(model, { id: "laptop", name: "Laptop" });
  model = addResource(model, { id: "switch", name: "Switch 2" });
  model = addChannel(model, { id: "steam", name: "Steam", allowedResourceIds: ["ally", "laptop"] });
  model = addChannel(model, { id: "nintendo", name: "Nintendo", allowedResourceIds: ["switch"] });
  model = addAccessMethod(model, { id: "owned", name: "Propio" });
  model = addAccess(model, "doom", {
    id: steamCopy,
    channelId: "steam",
    accessMethodId: "owned",
  });
  model = addAccess(model, "doom", {
    id: switchCopy,
    channelId: "nintendo",
    accessMethodId: "owned",
  });
  model = addContent(model, "doom", { id: "campaign", title: "Campaña", kind: "main" });
  return addContent(model, "doom", { id: "dlc", title: "DLC", kind: "extra" });
}

function journey(model: QuestModel, id: string) {
  return getJourney(getActivity(model, "doom"), id);
}
function begin(model: QuestModel, id = "run-1") {
  return startJourney(
    model,
    {
      activityId: "doom",
      id,
      scope: { kind: "content", contentId: "campaign" },
      context: { accessId: steamCopy, resourceId: "ally" },
    },
    day
  );
}
function expectError(fn: () => unknown, code: DomainError["code"]) {
  expect(fn).toThrow(DomainError);
  try {
    fn();
  } catch (error) {
    expect(error).toMatchObject({ code });
  }
}

describe("modelo objetivo: catálogo y contexto opcional", () => {
  it("crea un juego sin inventar contenido, copia, equipo ni misión", () => {
    const empty = emptyModel();
    const model = createActivity(empty, { id: "book", title: "  Libro físico " });
    expect(model.activities[0]).toMatchObject({
      title: "Libro físico",
      accesses: [],
      contents: [],
      journeys: [],
    });
    expect(model.queue).toEqual([{ activityId: "book", intent: "next" }]);
    expect(empty.activities).toEqual([]);
    const next = startJourney(
      model,
      { activityId: "book", id: "reading", context: { resourceId: null } },
      day
    );
    expect(next.activities[0].journeys[0]).toMatchObject({
      scope: { kind: "activity" },
      context: { resourceId: null },
      state: "active",
      startedOn: day,
    });
    expect(selectMissions(next)).toHaveLength(1);
  });
  it("separa canal, acceso y recurso, y permite varios accesos al mismo título", () => {
    const model = gaming();
    const game = model.activities[0];
    expect(game.accesses).toHaveLength(2);
    expect(allowedResources(model, game.accesses[0])).toEqual(["ally", "laptop"]);
    expect(allowedResources(model, game.accesses[1])).toEqual(["switch"]);
    expectError(
      () =>
        startJourney(
          model,
          {
            activityId: "doom",
            id: "bad",
            context: { accessId: steamCopy, resourceId: "switch" },
          },
          day
        ),
      "incompatible"
    );
    expectError(
      () =>
        addAccess(model, "doom", { id: "bad", channelId: "steam", allowedResourceIds: ["switch"] }),
      "incompatible"
    );
    expectError(() => addResource(model, { id: "another", name: " ALLY " }), "duplicate");
    expect(model.activities[0].journeys).toEqual([]);
  });
  it("distingue heredar recursos del canal de restringirlos a ninguno", () => {
    const model = addAccess(gaming(), "doom", {
      id: "not-installed",
      channelId: "steam",
      allowedResourceIds: [],
    });
    const access = model.activities[0].accesses.at(-1)!;
    expect(allowedResources(model, access)).toEqual([]);
    expect(
      startJourney(model, { activityId: "doom", id: "run", context: { accessId: access.id } }, day)
        .activities[0].journeys
    ).toHaveLength(1);
    expectError(
      () =>
        startJourney(
          model,
          { activityId: "doom", id: "run", context: { accessId: access.id, resourceId: "ally" } },
          day
        ),
      "incompatible"
    );
  });
  it("rechaza relaciones que pertenecen a otra actividad", () => {
    const model = createActivity(gaming(), { id: "other", title: "Otro juego" });
    expectError(
      () =>
        startJourney(
          model,
          { activityId: "other", id: "run", scope: { kind: "content", contentId: "campaign" } },
          day
        ),
      "not-found"
    );
    expectError(
      () =>
        startJourney(
          model,
          { activityId: "other", id: "run", context: { accessId: steamCopy } },
          day
        ),
      "not-found"
    );
    expectError(
      () => addAccess(model, "other", { id: steamCopy, channelId: "steam" }),
      "duplicate"
    );
  });
});

describe("una ejecución es la fuente de verdad", () => {
  it("inicia otro contenido sin reutilizar una partida pausada", () => {
    const paused = pauseJourney(begin(gaming()), "doom", "run-1");
    const model = startJourney(
      paused,
      {
        activityId: "doom",
        id: "run-2",
        scope: { kind: "content", contentId: "dlc" },
        context: { accessId: switchCopy, resourceId: "switch" },
      },
      tomorrow
    );
    expect(journey(model, "run-1")).toEqual(journey(paused, "run-1"));
    expect(journey(model, "run-2")).toMatchObject({
      ordinal: 2,
      state: "active",
      startedOn: tomorrow,
    });
    expect(selectMissions(model).map(item => item.journey.id)).toEqual(["run-2"]);
  });
  it("planifica sin iniciar y continúa la identidad seleccionada", () => {
    const planned = planJourney(gaming(), { id: "run-1", activityId: "doom", agenda });
    expect(journey(planned, "run-1").startedOn).toBeUndefined();
    expect(selectMissions(planned)[0].journey.state).toBe("planned");
    const active = resumeJourney(planned, { activityId: "doom", journeyId: "run-1", day });
    expect(journey(active, "run-1")).toMatchObject({ ordinal: 1, state: "active", startedOn: day });
    const paused = pauseJourney(active, "doom", "run-1");
    const resumed = resumeJourney(paused, {
      activityId: "doom",
      journeyId: "run-1",
      day: tomorrow,
    });
    expect(journey(resumed, "run-1").startedOn).toBe(day);
    expect(resumed.activities[0].journeys).toHaveLength(1);
  });
  it("cambia equipo en una ejecución y exige continuidad explícita al cambiar acceso", () => {
    const active = begin(gaming());
    const onLaptop = changeJourneyContext(active, {
      activityId: "doom",
      journeyId: "run-1",
      day: tomorrow,
      context: { accessId: steamCopy, resourceId: "laptop" },
    });
    expect(selectMissions(onLaptop)[0].journey.context.resourceId).toBe("laptop");
    expect(journey(onLaptop, "run-1").previousContexts[0].snapshot.resourceName).toBe("Ally");
    const transfer = {
      activityId: "doom",
      journeyId: "run-1",
      day: tomorrow,
      context: { accessId: switchCopy, resourceId: "switch" },
    };
    expectError(() => changeJourneyContext(onLaptop, transfer), "continuity-required");
    const moved = changeJourneyContext(onLaptop, { ...transfer, sameProgressConfirmed: true });
    expect(journey(moved, "run-1").previousContexts).toHaveLength(2);
    expect(journey(moved, "run-1").context.accessId).toBe(switchCopy);
    expect(moved.activities[0].journeys).toHaveLength(1);
  });
  it("la terminación del DLC no incrementa las terminaciones del juego implícitamente", () => {
    const active = startJourney(
      gaming(),
      { activityId: "doom", id: "dlc-run", scope: { kind: "content", contentId: "dlc" } },
      day
    );
    const closed = finishJourney(active, {
      activityId: "doom",
      journeyId: "dlc-run",
      day: tomorrow,
      outcome: "completed",
    });
    expect(activityMetrics(closed.activities[0])).toMatchObject({
      completions: 0,
      completedJourneys: 1,
    });
    expect(selectMissions(closed)).toEqual([]);
    expect(selectHistory(closed)).toHaveLength(1);
    expectError(
      () => resumeJourney(closed, { activityId: "doom", journeyId: "dlc-run", day: tomorrow }),
      "transition"
    );
    const finished = finishJourney(begin(closed), {
      activityId: "doom",
      journeyId: "run-1",
      day: tomorrow,
      outcome: "finished",
      completesActivity: true,
    });
    expect(activityMetrics(finished.activities[0])).toMatchObject({
      completions: 1,
      repetitions: 0,
      completedJourneys: 2,
    });
  });
  it("registra ejecución histórica sin inventar inicio, final, acceso o contenido de catálogo", () => {
    const past = recordPastJourney(gaming(), {
      activityId: "doom",
      id: "ancient",
      scope: { kind: "historical-content", title: "Expansión retirada" },
      snapshot: { channelName: "Disco original" },
      outcome: "finished",
    });
    expect(selectMissions(past)).toHaveLength(0);
    expect(selectHistory(past)[0].journey).toMatchObject({
      state: "finished",
      snapshot: { scopeTitle: "Expansión retirada", channelName: "Disco original" },
      completion: "content",
    });
    expect(journey(past, "ancient").endedOn).toBeUndefined();
    expectError(
      () =>
        startJourney(
          past,
          {
            activityId: "doom",
            id: "invalid",
            scope: { kind: "historical-content", title: "No catalogado" },
          },
          day
        ),
      "invalid"
    );
  });
  it("conserva histórico al retirar un acceso y bloquea retiro mientras se utiliza", () => {
    const active = begin(gaming());
    expectError(() => retireAccess(active, "doom", steamCopy), "in-use");
    expectError(() => retireContent(active, "doom", "campaign"), "in-use");
    const closed = finishJourney(active, {
      activityId: "doom",
      journeyId: "run-1",
      day: tomorrow,
      outcome: "completed",
    });
    const retired = retireContent(retireAccess(closed, "doom", steamCopy), "doom", "campaign");
    expect(journey(retired, "run-1")).toEqual(journey(closed, "run-1"));
    expect(selectHistory(retired)[0].journey.snapshot).toMatchObject({
      channelName: "Steam",
      scopeTitle: "Campaña",
    });
    expectError(() => begin(retired, "new"), "retired");
  });
  it("permite registrar sesiones independientes o vinculadas, sin duplicar minutos ni crear misiones", () => {
    const active = begin(gaming());
    const unlinked = recordSession(active, "doom", { id: "a", date: day, minutes: 40 });
    const linked = recordSession(unlinked, "doom", {
      id: "b",
      date: tomorrow,
      minutes: 15,
      journeyId: "run-1",
    });
    expect(activityMetrics(linked.activities[0])).toMatchObject({ sessions: 2, minutes: 55 });
    expectError(
      () => recordSession(linked, "doom", { id: "b", date: day, minutes: 1 }),
      "duplicate"
    );
    expectError(
      () => recordSession(linked, "doom", { id: "c", date: "2026-02-30", minutes: 1 }),
      "invalid"
    );
    expect(selectMissions(linked)).toHaveLength(1);
  });
});

describe("lista y planificación sin estados espejo", () => {
  it("no agenda automáticamente; detecta conflicto y no muta las otras ejecuciones", () => {
    const first = setJourneyAgenda(begin(gaming()), "doom", "run-1", agenda);
    const second = createActivity(first, { id: "next", title: "Otro juego" });
    expectError(
      () => planJourney(second, { activityId: "next", id: "second", agenda }),
      "conflict"
    );
    expect(second.activities[1].journeys).toHaveLength(0);
    const paused = pauseJourney(second, "doom", "run-1");
    const planned = planJourney(paused, { activityId: "next", id: "second", agenda });
    expectError(
      () => resumeJourney(planned, { activityId: "doom", journeyId: "run-1", day: tomorrow }),
      "conflict"
    );
    const withoutAgenda = setJourneyAgenda(planned, "doom", "run-1", undefined);
    const resumed = resumeJourney(withoutAgenda, {
      activityId: "doom",
      journeyId: "run-1",
      day: tomorrow,
    });
    expect(journey(resumed, "run-1").agenda).toBeUndefined();
    expect(selectMissions(resumed)).toHaveLength(2);
  });
  it("detecta excepciones puntuales en conflicto con recurrencias habilitadas", () => {
    const active = setJourneyAgenda(begin(gaming()), "doom", "run-1", agenda);
    const oneOff: Agenda = {
      slots: [],
      durationMin: 15,
      durationMax: 30,
      exceptions: [{ id: "x", action: "add", date: day, slotId: "first" }],
    };
    expectError(
      () => startJourney(active, { activityId: "doom", id: "second", agenda: oneOff }, day),
      "conflict"
    );
    const skipped = setJourneyAgenda(active, "doom", "run-1", {
      ...agenda,
      exceptions: [{ id: "skip", action: "skip", date: day, slotId: "first" }],
    });
    expect(
      startJourney(skipped, { activityId: "doom", id: "second", agenda: oneOff }, day).activities[0]
        .journeys
    ).toHaveLength(2);
  });
  it("deriva estado activo de la ejecución y conserva orden e intención independientes", () => {
    const model = createActivity(createActivity(gaming(), { id: "a", title: "A" }), {
      id: "b",
      title: "B",
    });
    const pinned = setQueuePreference(model, "a", { pinned: true });
    expect(moveQueueEntry(pinned, "doom", 2).queue.map(entry => entry.activityId)).toEqual([
      "b",
      "a",
      "doom",
    ]);
    expectError(() => moveQueueEntry(pinned, "a", 2), "in-use");
    const active = begin(pinned);
    expect(queueDisplayState(active, active.queue[0])).toBe("active");
    expect(active.queue).toEqual(pinned.queue);
    const deferred = pauseJourney(active, "doom", "run-1", true);
    expect(queueDisplayState(deferred, deferred.queue[0])).toBe("deferred");
    expect(deferred.queue).toEqual(pinned.queue);
  });
});

describe("corrección de datos opcionales y ciclo de vida", () => {
  it("completa acceso desconocido sin fingir una transferencia y rechaza IDs vacíos", () => {
    const model = startJourney(gaming(), { activityId: "doom", id: "run-1" }, day);
    const assigned = changeJourneyContext(model, {
      activityId: "doom",
      journeyId: "run-1",
      day,
      context: { accessId: steamCopy, resourceId: "ally" },
    });
    expect(journey(assigned, "run-1").previousContexts).toEqual([]);
    expectError(
      () =>
        changeJourneyContext(assigned, {
          activityId: "doom",
          journeyId: "run-1",
          day,
          context: { accessId: "" },
        }),
      "invalid"
    );
  });
  it("cancela solo una intención aún no iniciada", () => {
    const planned = planJourney(gaming(), { activityId: "doom", id: "run-1" });
    expect(cancelPlannedJourney(planned, "doom", "run-1").activities[0].journeys).toEqual([]);
    const started = resumeJourney(planned, { activityId: "doom", journeyId: "run-1", day });
    expectError(() => cancelPlannedJourney(started, "doom", "run-1"), "transition");
  });
  it("restaura acceso y contenido para continuar sin crear nuevos IDs", () => {
    const paused = pauseJourney(begin(gaming()), "doom", "run-1");
    const retired = retireContent(retireAccess(paused, "doom", steamCopy), "doom", "campaign");
    const input = { activityId: "doom", journeyId: "run-1", day: tomorrow };
    expectError(() => resumeJourney(retired, input), "retired");
    const restored = restoreContent(restoreAccess(retired, "doom", steamCopy), "doom", "campaign");
    expect(journey(resumeJourney(restored, input), "run-1").state).toBe("active");
  });
  it("no finaliza antes de una sesión vinculada ya registrada", () => {
    const model = recordSession(begin(gaming()), "doom", {
      id: "session",
      date: tomorrow,
      minutes: 10,
      journeyId: "run-1",
    });
    expectError(
      () =>
        finishJourney(model, { activityId: "doom", journeyId: "run-1", day, outcome: "finished" }),
      "invalid"
    );
  });
});
