import { describe, expect, it } from "vitest";
import { newSpace } from "../application/commands";
import { termsFor, runStatus, capabilityName } from "./labels";
import type { Execution } from "../domain/model";
describe("per-space language", () => {
  it.each([
    ["generic", "Actividad", "Ejecución"],
    ["gaming", "Juego", "Ejecución"],
    ["reading", "Libro", "Lectura"],
    ["learning", "Curso", "Recorrido"],
    ["projects", "Proyecto", "Ejecución"],
    ["custom", "Actividad", "Ejecución"],
  ] as const)("profile %s defaults to %s", (p, activity, execution) => {
    const s = newSpace("Prueba", p);
    expect(termsFor(s)).toMatchObject({ activity, execution });
    expect(s.activities).toEqual([]);
  });
  it("uses explicit words without altering another space or canonical facts", () => {
    const s = newSpace("Personal", "custom"),
      b = newSpace("Lectura", "reading");
    s.settings.vocabulary = { activity: "Tarea", parts: "Pasos", statusActive: "Trabajando" };
    const x = { state: "active" } as Execution;
    expect(runStatus(s, x)).toBe("Trabajando");
    expect(x.state).toBe("active");
    expect(capabilityName(s, "parts")).toBe("Pasos");
    expect(termsFor(b).activity).toBe("Libro");
  });
});
