/* global history */
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { chromium } from "playwright";
const url = process.env.BQ_V5_URL ?? "http://127.0.0.1:4175/";
const path = "artifacts/v5/b6-reconciliation";
await mkdir(path, { recursive: true });
const fixture = {
  format: "backlog-quest-space",
  schemaVersion: 6,
  space: { id: "reconciliation", name: "Conciliación sintética" },
  settings: {
    profile: "gaming",
    capabilities: [
      "planning",
      "agenda",
      "accesses",
      "resources",
      "environments",
      "parts",
      "sessions",
      "progress",
      "goals",
      "customFields",
    ],
    hidePrivateByDefault: true,
  },
  catalogs: { resources: [], environments: [], platforms: [], accessMethods: [], slots: [] },
  activities: [
    {
      id: "a",
      title: "Ágata",
      availability: "unrestricted",
      priority: "normal",
      parts: [{ id: "p", title: "Parte antigua", historicalFacts: { untrackedCompletions: 2 } }],
      accesses: [],
      executions: [
        {
          id: "old",
          state: "closed",
          scope: { kind: "activity" },
          context: {},
          previousContexts: [],
          result: { outcome: "finished", credit: "activity" },
          closedOn: "2026-09-10",
          snapshot: {
            activityTitle: "Ágata",
            platformName: "Tienda antigua",
            resourceName: "Equipo antiguo",
          },
        },
      ],
      sessions: [
        {
          id: "s",
          on: "2026-09-10",
          minutes: 25,
          context: {},
          snapshot: { activityTitle: "Ágata", resourceName: "Equipo antiguo" },
        },
      ],
    },
    {
      id: "secret",
      title: "Privado de prueba",
      availability: "unrestricted",
      priority: "normal",
      private: true,
      parts: [],
      accesses: [],
      executions: [],
      sessions: [],
    },
  ],
  planning: { queue: [] },
  events: [],
};
for (const width of [384, 1280]) {
  const browser = await chromium.launch({
    headless: true,
    ...(process.env.BQ_CHROMIUM
      ? {
          executablePath: process.env.BQ_CHROMIUM,
          args: ["--no-sandbox", "--single-process", "--disable-dev-shm-usage", "--disable-gpu"],
        }
      : {}),
  });
  try {
    const ctx = await browser.newContext({
      viewport: { width, height: 854 },
      acceptDownloads: true,
      hasTouch: width === 384,
    });
    const page = await ctx.newPage();
    page.setDefaultTimeout(10000);
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    page.on("dialog", d => void d.accept());
    const b = (name, root = page) => root.getByRole("button", { name, exact: true });
    const nav = name => b(name, page.getByRole("navigation"));
    const d = () => page.getByRole("dialog");
    const label = (name, root = page) => root.getByLabel(name, { exact: true });
    const openDetail = async () => {
      await nav("Biblioteca").click();
      await b("Ver detalle").click();
      await d().waitFor();
    };
    await page.goto(url);
    await b("Configuración").click();
    await label("Importar respaldo v6").setInputFiles({
      name: "reconciliation.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(fixture)),
    });
    await b("Importar 1 espacios", d()).click();
    await label("Buscar").fill("Ágata");
    await page.getByText("1 resultados", { exact: true }).waitFor();
    await nav("Inicio").click();
    await page.evaluate(() => history.back());
    await label("Buscar").waitFor();
    assert.equal(await label("Buscar").inputValue(), "Ágata");
    await openDetail();
    await b("Editar juego", d()).click();
    await label("Imagen local", d()).setInputFiles({
      name: "synthetic.png",
      mimeType: "image/png",
      buffer: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X6sUAAAAASUVORK5CYII=",
        "base64"
      ),
    });
    await d().getByText("Imagen local incluida en el borrador.").waitFor();
    await b("Guardar cambios", d()).click();
    await b("+ Ejecución", d()).click();
    await d().getByText("Contexto opcional", { exact: true }).click();
    await d().getByText("Crear relaciones en este borrador", { exact: true }).click();
    await label("Nuevo entorno", d()).fill("Entorno desechado");
    await b("Agregar entorno al borrador", d()).click();
    await b("Cerrar", d()).click();
    await d().waitFor({ state: "hidden" });
    await openDetail();
    await b("+ Ejecución", d()).click();
    await label("Qué quieres hacer", d()).selectOption("closed");
    await d().getByText("Contexto opcional", { exact: true }).click();
    await d().getByText("Crear relaciones en este borrador", { exact: true }).click();
    await label("Nuevo entorno", d()).fill("Entorno nuevo");
    await b("Agregar entorno al borrador", d()).click();
    await label("Nuevo recurso físico", d()).fill("Equipo nuevo");
    await b("Agregar recurso al borrador", d()).click();
    await label("Fecha de cierre conocida", d()).fill("2026-10-01");
    await b("Registrar resultado", d()).click();
    await d().getByText("Equipo nuevo", { exact: false }).first().waitFor();
    await b("Cerrar", d()).click();
    await d().waitFor({ state: "hidden" });
    await nav("Plan").click();
    await b("Historial").click();
    await label("Fecha de cierre desde").fill("2026-10-01");
    await label("Recurso físico").selectOption({ label: "Equipo nuevo" });
    assert.equal(await b("Abrir ejecución").count(), 1);
    await b("Limpiar filtros").click();
    await page
      .getByText("Parte antigua: 2 créditos históricos de parte sin ejecución individual")
      .waitFor();
    await label("Plataforma").selectOption({ label: "Tienda antigua" });
    assert.equal(await b("Abrir ejecución").count(), 1);
    await b("Abrir ejecución").click();
    await b("Editar datos de ejecución", d()).click();
    await label("Nombre de ejecución", d()).fill("Recorrido corregido");
    await b("Guardar datos de ejecución", d()).click();
    await d().getByText("Recorrido corregido", { exact: true }).waitFor();
    await page.evaluate(() => history.back());
    await d().getByRole("heading", { name: "Ágata", exact: true }).waitFor();
    await b("Cerrar", d()).click();
    await d().waitFor({ state: "hidden" });
    await b("Configuración").click();
    await b("+ Plantilla de actividad").click();
    await label("Nombre de plantilla", d()).fill("Preset sintético");
    await b("Guardar plantilla", d()).click();
    await d().waitFor({ state: "hidden" });
    await b("Editar Preset sintético").click();
    await label("Nombre de plantilla", d()).fill("Preset corregido");
    await b("Guardar plantilla", d()).click();
    await d().waitFor({ state: "hidden" });
    await b("Editar Preset corregido").waitFor();
    const exportPromise = page.waitForEvent("download");
    await b("Exportar espacio").click();
    const file = await exportPromise;
    const data = JSON.parse(await readFile(await file.path(), "utf8"));
    assert.equal(data.catalogs.environments.length, 1);
    assert.equal(data.catalogs.environments[0].name, "Entorno nuevo");
    assert.equal(data.catalogs.resources.length, 1);
    const activity = data.activities.find(a => a.id === "a");
    assert.ok(activity.cover.startsWith("data:image/png;base64,"));
    assert.equal(activity.executions.find(r => r.id === "old").label, "Recorrido corregido");
    assert.equal(activity.executions.length, 2);
    assert.equal(activity.sessions[0].minutes, 25);
    assert.equal(activity.parts[0].historicalFacts.untrackedCompletions, 2);
    assert.equal(data.settings.presets.activities[0].name, "Preset corregido");
    assert.deepEqual(errors, []);
    await page.screenshot({ path: path + "/" + width + ".png" });
    await ctx.close();
    console.log("B6.01 reconciliation browser " + width + ": OK");
  } finally {
    await browser.close();
  }
}
