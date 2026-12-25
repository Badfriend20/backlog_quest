import {
  installSpaceReader,
  projectSpaceForSmoke,
  packSmokeSpace,
} from "./space-smoke-helpers.mjs";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { chromium } from "playwright";
import { createRequire } from "node:module";

const browser = await chromium.launch();
const key = "backlog-quest:data:v5";
const registry = "backlog-quest:workspaces:v5";
const base = "http://127.0.0.1:4173/";
const data = projectSpaceForSmoke(
  JSON.parse(await fs.readFile("public/examples/backlog-quest-ejemplo-videojuegos.json", "utf8"))
);
data.preferences.activeView = "library";
const target = data.games.find(
  game =>
    !game.private &&
    !game.archived &&
    !game.dependencies.length &&
    !data.missions.some(mission => mission.gameId === game.id)
);
target.customFields = [{ id: "legacy", label: "Anterior", value: "Texto antiguo" }];
const ctx = await browser.newContext({
  viewport: { width: 1280, height: 900 },
  acceptDownloads: true,
});
const page = await ctx.newPage();
await installSpaceReader(page);
const errors = [];
page.on("pageerror", error => errors.push(error.message));
page.on("dialog", dialog => dialog.accept());
await page.addInitScript(
  ({ data, key }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(data));
  },
  { data: packSmokeSpace(data), key }
);
const button = name => page.getByRole("button", { name, exact: true });
const label = name => page.getByLabel(name, { exact: true });
const state = () => page.evaluate(key => globalThis.readQuestSmoke(key), key);
const spaces = () => page.evaluate(key => JSON.parse(localStorage.getItem(key) || "[]"), registry);
const activity = async () => (await state()).games.find(game => game.id === target.id);
async function download(name) {
  const pending = page.waitForEvent("download");
  await button(name).click();
  return JSON.parse(await fs.readFile(await (await pending).path(), "utf8"));
}
async function partialImport(bundle) {
  await label("Archivo parcial JSON").setInputFiles({
    name: "parcial.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(bundle)),
  });
  await page.getByRole("region", { name: "Vista previa de importación parcial" }).waitFor();
}
try {
  await page.goto(base);
  await page.getByRole("button", { name: /^Filtros/ }).click();
  const libraryFilters = page.getByRole("dialog", { name: "Filtros" });
  await libraryFilters.getByRole("textbox", { name: "Buscar en biblioteca" }).fill(target.title);
  await libraryFilters.getByRole("button", { name: "Ver resultados" }).click();
  await libraryFilters.waitFor({ state: "hidden" });
  await button("Abrir " + target.title).click();
  const fields = page
    .getByRole("heading", { name: "Campos personalizados", exact: true })
    .locator("..");
  const field = name => fields.getByLabel(name, { exact: true });
  const fieldButton = name => fields.getByRole("button", { name, exact: true });
  for (const [type, value] of [
    ["text", "prueba"],
    ["number", "42"],
    ["date", "2026-04-10"],
    ["boolean", "true"],
    ["select", "Opción B"],
  ]) {
    await field("Nombre").fill(type);
    await field("Tipo de campo").selectOption(type);
    if (type === "select") await field("Opciones (una por línea)").fill("Opción A\nOpción B");
    if (type === "boolean" || type === "select") await field("Valor").selectOption(value);
    else await field("Valor").fill(value);
    await fieldButton("Agregar campo").click();
  }
  await fieldButton("Editar campo").first().click();
  await field("Valor").fill("Texto conservado");
  await fieldButton("Guardar campo").click();
  await label("Unidad de progreso").fill("Páginas");
  await label("Valor actual").fill("0");
  await label("Meta de progreso").fill("200");
  await button("Guardar progreso").click();
  await label("Fecha").fill("2026-04-10");
  await label("Minutos").fill("45");
  await button("Registrar sesión").click();
  await page.waitForFunction(
    ({ key, id }) =>
      globalThis
        .readQuestSmoke(key)
        .games.find(game => game.id === id)
        .sessions?.some(session => session.minutes === 45 && session.date === "2026-04-10"),
    { key, id: target.id }
  );
  assert.equal((await activity()).customFields.length, 6);
  assert.equal((await activity()).customFields[0].value, "Texto conservado");
  assert.deepEqual((await activity()).measuredProgress, {
    unit: "Páginas",
    current: 0,
    target: 200,
  });
  await page.reload();
  await page.getByRole("heading", { name: "Campos personalizados", exact: true }).waitFor();
  assert.equal((await activity()).customFields.length, 6);
  await page.locator(".sidebar nav button").nth(6).click();
  await button("Objetivos mensuales y anuales").click();
  await label("Periodo (AAAA o AAAA-MM)").fill("2026-04");
  await label("Métrica").selectOption("minutes");
  await label("Meta").fill("60");
  await button("Crear objetivo de periodo").click();
  await label("Periodo (AAAA o AAAA-MM)").fill("2026");
  await label("Métrica").selectOption("sessions");
  await button("Crear objetivo de periodo").click();
  await page.waitForFunction(
    key => globalThis.readQuestSmoke(key).preferences.periodGoals?.length === 2,
    key
  );
  const count = (await state()).games.length;
  await button("Volver a configuración").click();
  await button("Espacios independientes").click();
  await button("Duplicar espacio").click();
  const duplicateDialog = page.getByRole("dialog");
  await duplicateDialog.getByLabel("Nombre del duplicado").fill("Copia fase 8");
  await duplicateDialog.getByRole("checkbox", { name: /Copiar todo/ }).check();
  await duplicateDialog.getByRole("button", { name: "Duplicar espacio", exact: true }).click();
  const copy = (await spaces()).find(item => item.name === "Copia fase 8");
  assert.ok(copy);
  await label("Espacio a administrar").selectOption(copy.id);
  await button("Archivar espacio").click();
  assert.equal((await spaces()).find(item => item.id === copy.id).archived, true);
  const bundle = await download("Exportar todos los espacios");
  assert.ok(bundle.spaces.some(item => item.name === copy.name && item.archived));
  await button("Restaurar espacio").click();
  await button("Vaciar espacio").click();
  const emptied = await page.evaluate(({ key, id }) => globalThis.readQuestSmoke(key + ":" + id), {
    key,
    id: copy.id,
  });
  assert.equal(emptied.games.length, 0);
  await button("Archivar espacio").click();
  await button("Eliminar espacio").click();
  assert.ok(!(await spaces()).some(item => item.id === copy.id));
  assert.equal((await state()).games.length, count);
  await label("Importar conjunto como espacios nuevos").setInputFiles({
    name: "espacios.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(bundle)),
  });
  await page.getByText("2 espacios importados sin reemplazar los actuales.").waitFor();
  assert.ok((await spaces()).some(item => item.name === copy.name && item.archived));
  await button("Volver a configuración").click();
  await button("Importar y exportar respaldo").click();
  await label("Actividad a exportar").selectOption(target.id);
  await button("Preparar exportación parcial").click();
  const exported = await download("Descargar exportación parcial");
  assert.equal(exported.kind, "activities");
  assert.equal(exported.activities.length, 1);
  assert.equal(exported.activities[0].customFields.length, 6);
  assert.equal(exported.activities[0].measuredProgress.current, 0);
  assert.ok(!("missions" in exported));
  for (const kind of ["catalogs", "settings"]) {
    await label("Tipo de exportación parcial").selectOption(kind);
    await button("Preparar exportación parcial").click();
    const partial = await download("Descargar exportación parcial");
    assert.equal(partial.kind, kind);
    assert.ok(!("activities" in partial));
    await partialImport(partial);
    await button("Aplicar exportación parcial").click();
    await page
      .getByRole("region", { name: "Vista previa de importación parcial" })
      .waitFor({ state: "hidden" });
    assert.equal((await state()).games.length, count);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addScriptTag({ path: createRequire(import.meta.url).resolve("axe-core/axe.min.js") });
  const issues = await page.evaluate(async () => {
    const result = await globalThis.axe.run(globalThis.document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] },
    });
    return result.violations.map(item => ({
      id: item.id,
      nodes: item.nodes.map(node => node.target),
    }));
  });
  assert.deepEqual(issues, []);
  assert.ok(
    await page.evaluate(
      () => globalThis.document.documentElement.scrollWidth <= globalThis.innerWidth + 1
    )
  );
  await fs.mkdir("artifacts/v3", { recursive: true });
  await page.screenshot({ path: "artifacts/v3/phase8-mobile.png", animations: "disabled" });
  assert.deepEqual(errors, []);
  console.log(
    "PHASE8_OK typed fields, measured progress, period goals, workspace lifecycle, partial exports, mobile accessibility"
  );
} finally {
  await browser.close();
}
