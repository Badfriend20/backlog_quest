/* global document, window, innerWidth */
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { chromium } from "playwright";
const require = createRequire(import.meta.url);
const url = process.env.BQ_V5_URL ?? "http://127.0.0.1:4175/";
const output = "artifacts/v5/b5";
await mkdir(output, { recursive: true });
const fixture = {
  format: "backlog-quest-space",
  schemaVersion: 6,
  space: { id: "s-rotation", name: "Rotación sintética" },
  settings: {
    profile: "gaming",
    capabilities: ["planning", "agenda", "resources", "accesses", "environments", "goals"],
    vocabulary: {
      activity: "Tarea",
      activities: "Tareas",
      collection: "Colección",
      execution: "Trabajo",
      executions: "Trabajos",
      mission: "Encargo",
      missions: "Encargos",
      statusRepeating: "Repetir",
    },
  },
  catalogs: {
    resources: [
      { id: "r1", name: "Equipo A", priority: "normal", environmentIds: ["win", "baz"] },
      { id: "r2", name: "Equipo B", priority: "normal", environmentIds: ["win"] },
    ],
    environments: [
      { id: "win", name: "Windows" },
      { id: "baz", name: "Bazzite" },
    ],
    platforms: [{ id: "shop", name: "Tienda", compatibility: { default: "allow" } }],
    accessMethods: [],
    slots: [
      { id: "am", name: "Mañana", startsAt: "09:00", endsAt: "10:00" },
      { id: "pm", name: "Tarde", startsAt: "19:00", endsAt: "20:00" },
    ],
  },
  activities: Array.from({ length: 85 }, (_, i) => ({
    id: "a" + i,
    title: "Caso " + String(i).padStart(2, "0"),
    priority: "normal",
    availability: "unrestricted",
    parts: [],
    accesses: [
      {
        id: "license" + i,
        label: "Licencia " + i,
        platformId: "shop",
        availability: "available",
        ...(i === 3 ? { compatibility: { default: "deny" } } : {}),
      },
    ],
    executions:
      i < 2
        ? [
            {
              id: "run" + i,
              state: "planned",
              scope: { kind: "activity" },
              context: { accessId: "license" + i, resourceId: "r1", environmentId: "win" },
              previousContexts: [],
            },
          ]
        : [],
    sessions: [],
    ...(i === 84 ? { private: true } : {}),
  })),
  planning: {
    queue: Array.from({ length: 85 }, (_, i) => ({ activityId: "a" + i, intent: "next" })),
  },
  events: [],
};
const browser = await chromium.launch({
  headless: true,
  ...(process.env.BQ_CHROMIUM
    ? {
        executablePath: process.env.BQ_CHROMIUM,
        args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"],
      }
    : {}),
});
try {
  for (const [width, height] of [
    [384, 854],
    [1280, 900],
  ]) {
    const ctx = await browser.newContext({ viewport: { width, height }, acceptDownloads: true });
    const page = await ctx.newPage();
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    page.on("dialog", d => d.accept());
    const button = (name, root = page) => root.getByRole("button", { name, exact: true });
    const dialog = () => page.getByRole("dialog");
    const nav = name => button(name, page.getByRole("navigation"));
    const card = name =>
      page.locator("article.queue-card").filter({ has: page.getByText(name, { exact: true }) });
    const saved = async text => page.getByText(text, { exact: true }).waitFor();
    async function capture(name) {
      await page.screenshot({
        path: `${output}/${width}-${name}.png`,
        fullPage: false,
        animations: "disabled",
      });
      const geometry = await page.evaluate(() => {
        const container = document.querySelector("dialog[open]") ?? document.documentElement;
        return {
          overflow: document.documentElement.scrollWidth > innerWidth,
          small: [
            ...container.querySelectorAll(
              "button:not([disabled]),select:not([disabled]),input:not([disabled]):not([type=checkbox])"
            ),
          ]
            .filter(e => e.getClientRects().length)
            .filter(e => {
              const r = e.getBoundingClientRect();
              return r.width < 43 || r.height < 43;
            })
            .map(e => e.textContent || e.getAttribute("aria-label") || e.tagName),
        };
      });
      assert.equal(geometry.overflow, false, name + " overflow");
      assert.deepEqual(geometry.small, [], name + " touch targets");
      await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
      const violations = await page.evaluate(async () =>
        (
          await window.axe.run({
            runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] },
          })
        ).violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) }))
      );
      assert.deepEqual(violations, [], name + " axe");
    }
    await page.goto(url);
    await button("Configuración").click();
    await page.getByLabel("Importar respaldo v6").setInputFiles({
      name: "synthetic-b5.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(fixture)),
    });
    await button("Importar 1 espacios", dialog()).click();
    await nav("Lista").click();
    await page.getByText("84 entradas", { exact: true }).waitFor();
    assert.equal(await page.locator("article.queue-card").count(), 36);
    await card("1. Caso 00").getByText("Organizar", { exact: true }).click();
    await button("Fijar puesto", card("1. Caso 00")).click();
    await saved("Puesto fijo.");
    await card("2. Caso 01").getByText("Organizar", { exact: true }).click();
    await button("Mover a posición", card("2. Caso 01")).click();
    await dialog().getByLabel("Posición final").fill("1");
    assert.equal(await button("Confirmar movimiento", dialog()).isDisabled(), true);
    await dialog().getByLabel("Posición final").fill("4");
    await button("Confirmar movimiento", dialog()).click();
    await saved("Orden manual actualizado.");
    await card("4. Caso 01").waitFor();
    await page.evaluate(() => window.scrollTo(0, 0));
    await capture("manual");
    await button("Revisión").click();
    await button("Seleccionar las 84 filtradas").click();
    await button("Asignar contexto").click();
    await dialog().getByLabel("Modo", { exact: true }).selectOption("fixed");
    await dialog().getByLabel("Recurso físico", { exact: true }).selectOption("r1");
    await dialog().getByLabel("Entorno", { exact: true }).selectOption("baz");
    await dialog().getByText("83 de 84 compatibles", { exact: true }).waitFor();
    await capture("asignacion-lote");
    await button("Guardar asignación", dialog()).click();
    await saved("Asignación futura actualizada.");
    await button("Limpiar selección").click();
    await page.getByLabel("Buscar en Lista").fill("Caso 02");
    await page.getByLabel("Prioridad de Caso 02").selectOption("critical");
    await saved("Prioridad actualizada.");
    await page.getByLabel("Buscar en Lista").fill("");
    await button("Sugerida").click();
    const suggest = page.locator("article.queue-card").first();
    await suggest.getByText("Caso 02", { exact: true }).waitFor();
    await suggest.getByText("Por qué se sugiere", { exact: true }).click();
    await page.evaluate(() => window.scrollTo(0, 0));
    await capture("sugerida");
    await button("Preparar trabajo", suggest).click();
    await dialog().getByRole("heading", { name: "Crear trabajo", exact: true }).waitFor();
    assert.equal(await dialog().getByLabel("Recurso físico", { exact: true }).inputValue(), "r1");
    assert.equal(await dialog().getByLabel("Entorno", { exact: true }).inputValue(), "baz");
    await button("Cerrar", dialog()).click();
    await nav("Plan").click();
    const planCard = name =>
      page.locator("article.plan-card").filter({ has: page.getByText(name, { exact: true }) });
    await button("Abrir trabajo", planCard("Caso 00")).click();
    await button("Agregar agenda", dialog()).click();
    await dialog().getByLabel("Franja recurrente").selectOption("am");
    await button("Agregar recurrencia", dialog()).click();
    await button("Guardar agenda", dialog()).click();
    await saved("Agenda guardada.");
    await button("Cerrar", dialog()).click();
    await button("Abrir trabajo", planCard("Caso 01")).click();
    await button("Agregar agenda", dialog()).click();
    await dialog().getByLabel("Franja recurrente").selectOption("am");
    await button("Agregar recurrencia", dialog()).click();
    await dialog().getByText("1 conflicto de día/franja", { exact: true }).waitFor();
    assert.equal(await button("Guardar agenda", dialog()).isDisabled(), true);
    await button("Ver 1 conflicto", dialog()).click();
    await dialog()
      .getByText("1 conflicto de día/franja", { exact: true })
      .evaluate(el => el.scrollIntoView({ block: "center" }));
    await capture("conflicto-agenda");
    await button("Quitar", dialog()).click();
    await dialog().getByLabel("Franja recurrente").selectOption("pm");
    await button("Agregar recurrencia", dialog()).click();
    await button("Guardar agenda", dialog()).click();
    await saved("Agenda guardada.");
    await button("Cerrar", dialog()).click();
    await button("Agenda").click();
    await page.getByLabel("Desde", { exact: true }).fill("2026-12-28");
    await page.getByRole("button", { name: "Abrir trabajo: Caso 00", exact: true }).waitFor();
    await page.getByRole("button", { name: "Abrir trabajo: Caso 01", exact: true }).waitFor();
    await page.evaluate(() => window.scrollTo(0, 0));
    await capture("agenda");
    await nav("Inicio").click();
    await page.getByRole("heading", { name: "Próximos", exact: true }).waitFor();
    await capture("inicio");
    await button("Configuración").click();
    const dl = page.waitForEvent("download");
    await button("Exportar espacio").click();
    const result = JSON.parse(await readFile(await (await dl).path(), "utf8"));
    assert.equal(result.planning.queue.length, 85);
    assert.equal(result.planning.queue[0].activityId, "a0");
    assert.equal(result.planning.queue[0].pinned, true);
    assert.equal(result.planning.queue[3].activityId, "a1");
    assert.equal(
      result.planning.queue.filter(q => q.assignment?.context.resourceId === "r1").length,
      83
    );
    assert.equal(result.activities.find(a => a.id === "a2").priority, "critical");
    assert.equal(result.activities.find(a => a.id === "a2").executions.length, 0);
    assert.equal(
      result.activities.find(a => a.id === "a0").executions[0].agenda.recurrences[0].slotId,
      "am"
    );
    assert.equal(
      result.activities.find(a => a.id === "a1").executions[0].agenda.recurrences[0].slotId,
      "pm"
    );
    assert.equal(result.activities.find(a => a.id === "a84").private, true);
    assert.deepEqual(errors, []);
    console.log(
      "B5 browser",
      width,
      "manual pins, movement, full-filter 84 selection, context preview, rank, plan conflict and export verified"
    );
    await ctx.close();
  }
} finally {
  await browser.close();
}
