import { expect, it } from "vitest";
import { emptyModel } from "./model";
import { addContent, createActivity } from "./catalog";
import { startJourney, finishJourney, recordSession } from "./journeys";
import { inspectModel } from "./integrity";

it("acepta el documento canónico creado por los comandos y rechaza relaciones inválidas", () => {
  const day = "2026-12-24";
  let model = createActivity(emptyModel(), { id: "a", title: "Uno" });
  model = addContent(model, "a", { id: "content", title: "Campaña", kind: "main" });
  model = startJourney(
    model,
    { id: "run", activityId: "a", scope: { kind: "content", contentId: "content" } },
    day
  );
  model = recordSession(model, "a", { id: "session", date: day, minutes: 15, journeyId: "run" });
  model = finishJourney(model, { activityId: "a", journeyId: "run", day, outcome: "finished" });
  expect(inspectModel(model)).toEqual([]);
  const corrupted = structuredClone(model);
  corrupted.activities[0].journeys[0].context.accessId = "missing";
  corrupted.activities[0].sessions[0].journeyId = "missing";
  corrupted.activities[0].dependencies = ["a"];
  expect(inspectModel(corrupted).map(issue => issue.path)).toEqual([
    "activities.a.dependencies",
    "activities.a.journeys.run.context",
    "activities.a.sessions.session",
  ]);
});
