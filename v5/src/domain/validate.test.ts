import { describe, expect, it } from "vitest";
import { validateDocument } from "./validate";
import type { Bundle, SpaceDocument } from "./model";
import generic from "../../../docs/transformation/contract/examples/01-generic.json";
import gaming from "../../../docs/transformation/contract/examples/02-gaming.json";
import projects from "../../../docs/transformation/contract/examples/05-projects.json";
import bundle from "../../../docs/transformation/contract/examples/10-bundle.json";

const docs = import.meta.glob("../../../docs/transformation/contract/examples/*.json", {
  eager: true,
  import: "default",
});
describe("v6 canonical contract", () => {
  for (const [path, doc] of Object.entries(docs))
    it("round-trips " + path.split("/").at(-1), () => {
      expect(validateDocument(JSON.parse(JSON.stringify(doc)))).toEqual(doc);
    });
  const bad: [string, (d: SpaceDocument) => void][] = [
    ["old schema", d => Object.assign(d, { schemaVersion: 5 })],
    ["projection", d => Object.assign(d, { missions: [] })],
    [
      "blank title",
      d => {
        d.activities[0].title = " ";
      },
    ],
    [
      "identity collision",
      d => {
        d.catalogs.resources[0].id = "env-win";
      },
    ],
    [
      "missing environment",
      d => {
        d.catalogs.resources[0].environmentIds = ["missing"];
      },
    ],
    [
      "wrong access owner",
      d => {
        d.activities[0].executions[1].context.accessId = "a-orbit-steam";
      },
    ],
    [
      "missing part",
      d => {
        d.activities[0].executions[1].scope = { kind: "part", partId: "missing" };
      },
    ],
    [
      "dangling queue",
      d => {
        d.planning.queue[0].activityId = "missing";
      },
    ],
    [
      "duplicate queue",
      d => {
        d.planning.queue.push(d.planning.queue[0]);
      },
    ],
    [
      "fixed without ID",
      d => {
        d.planning.queue[1].assignment = { mode: "fixed", context: { resourceId: null } };
      },
    ],
    [
      "duplicate policy",
      d => {
        const r = d.catalogs.platforms[0].compatibility!.rules!;
        r.push(r[0]);
      },
    ],
    [
      "policy dangling",
      d => {
        d.catalogs.platforms[0].compatibility!.rules!.push({
          match: { resourceId: "absent" },
          effect: "allow",
        });
      },
    ],
    [
      "self dependency",
      d => {
        d.activities[0].dependencyIds = ["a-nebula"];
      },
    ],
    [
      "cycle",
      d => {
        d.activities[0].dependencyIds = ["a-orbit"];
      },
    ],
    [
      "planned snapshot",
      d => {
        d.activities[2].executions[0].snapshot = { activityTitle: "Caverna" };
      },
    ],
    [
      "closed no result",
      d => {
        delete d.activities[0].executions[0].result;
      },
    ],
    [
      "abandoned credit",
      d => {
        d.activities[0].executions[0].result!.outcome = "abandoned";
      },
    ],
    [
      "wrong credit",
      d => {
        d.activities[0].executions[0].scope = { kind: "activity" };
        d.activities[0].executions[0].result = { outcome: "finished", credit: "part" };
      },
    ],
    [
      "reverse dates",
      d => {
        Object.assign(d.activities[0].executions[0], {
          startedOn: "2026-12-09",
          closedOn: "2026-12-01",
        });
      },
    ],
    [
      "invalid real date",
      d => {
        d.activities[0].executions[0].closedOn = "2026-02-30";
      },
    ],
    [
      "duplicate exception",
      d => {
        const x = d.activities[0].executions[1].agenda!.exceptions;
        x.push(x[0]);
      },
    ],
    [
      "reverse estimate",
      d => {
        d.activities[0].executions[1].agenda!.estimate = { minMinutes: 60, maxMinutes: 20 };
      },
    ],
    [
      "wrong session owner",
      d => {
        d.activities[0].sessions[0].executionId = "x-plan";
      },
    ],
    [
      "session on planned",
      d => {
        d.activities[2].sessions = [{ id: "s-plan-fake", executionId: "x-plan", on: "2026-12-20" }];
      },
    ],
    [
      "session before run",
      d => {
        d.activities[0].sessions[0].on = "2026-12-01";
      },
    ],
    [
      "session empty",
      d => {
        d.activities[0].sessions[1].notes = "";
      },
    ],
    [
      "historic wrong kind",
      d => {
        d.activities[0].executions[0].context.resourceId = "p-steam";
      },
    ],
    [
      "lost snapshot",
      d => {
        delete d.activities[0].executions[1].snapshot;
      },
    ],
    [
      "dangling filter",
      d => {
        d.settings.savedViews = [
          { id: "new-view", name: "Filtro", area: "queue", filters: { resourceId: "missing" } },
        ];
      },
    ],
  ];
  for (const [name, change] of bad)
    it("rejects " + name, () => {
      const d = structuredClone(gaming) as SpaceDocument;
      change(d);
      expect(() => validateDocument(d)).toThrow();
    });
  it("rejects invalid select", () => {
    const d = structuredClone(projects) as SpaceDocument;
    const f = d.activities[0].customFields![0];
    if (f.type === "select") f.value = "1:6";
    else throw Error("Fixture changed");
    expect(() => validateDocument(d)).toThrow();
  });
  it("rejects duplicate bundle identities", () => {
    const d = structuredClone(bundle) as Bundle;
    d.spaces.push(d.spaces[0]);
    expect(() => validateDocument(d)).toThrow();
  });
  it("preserves optional absent values", () => expect(validateDocument(generic)).toEqual(generic));
});
