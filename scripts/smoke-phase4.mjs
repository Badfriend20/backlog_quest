import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { Buffer } from "node:buffer";
import { chromium } from "playwright";

const browser = await chromium.launch();
const base = "http://127.0.0.1:4173/";
const seed = JSON.parse(
  await fs.readFile("public/examples/backlog-quest-ejemplo-videojuegos.json", "utf8")
);
seed.preferences.activeView = "library";
const context = await browser.newContext({
  viewport: { width: 1280, height: 900 },
  acceptDownloads: true,
});
const page = await context.newPage();
const errors = [];
page.on("pageerror", error => errors.push(error.message));
page.on("dialog", dialog => dialog.accept());
await page.addInitScript(value => {
  if (!localStorage.getItem("backlog-quest:data:v2"))
    localStorage.setItem("backlog-quest:data:v2", JSON.stringify(value));
}, seed);
const state = () => page.evaluate(() => JSON.parse(localStorage.getItem("backlog-quest:data:v2")));
const button = name => page.getByRole("button", { name, exact: true });
const dialog = () => page.getByRole("dialog").last();
const search = page.locator(".search-field input");
const open = async title => {
  await search.fill(title);
  await button("Abrir " + title).click();
  await page.getByRole("heading", { name: title, exact: true }).waitFor();
};
const back = async () => {
  await button("← Volver").click();
  await search.waitFor();
};
const go = async i => page.locator(".sidebar nav button").nth(i).click();
const waitState = async (predicate, arg) => page.waitForFunction(predicate, arg);
try {
  await page.goto(base);
  await search.waitFor();
  const target = seed.games.find(
    g => !g.private && !seed.missions.some(m => m.gameId === g.id && m.status === "active")
  );
  const active = seed.games.find(g =>
    seed.missions.some(m => m.gameId === g.id && m.status === "active")
  );
  await open(active.title);
  assert.equal(await button("Archivar").isDisabled(), true);
  await back();
  await open(target.title);
  await button("Marcar favorito").click();
  await button("Quitar favorito").waitFor();
  const canvasImage = await page.evaluate(() => {
    const canvas = globalThis.document.createElement("canvas");
    canvas.width = 8;
    canvas.height = 8;
    return canvas.toDataURL("image/png").split(",")[1];
  });
  await page
    .getByLabel("Portada local")
    .setInputFiles({
      name: "cover.png",
      mimeType: "image/png",
      buffer: Buffer.from(canvasImage, "base64"),
    });
  await button("Quitar portada").waitFor();
  const beforeSessions = (await state()).games.find(g => g.id === target.id).sessions?.length ?? 0;
  await page.getByLabel("Minutos", { exact: true }).fill("25");
  await button("Registrar sesión").click();
  await waitState(
    ({ id, n }) =>
      (JSON.parse(localStorage.getItem("backlog-quest:data:v2")).games.find(g => g.id === id)
        .sessions?.length ?? 0) === n,
    { id: target.id, n: beforeSessions + 1 }
  );
  await button("Duplicar sin historial").click();
  await waitState(
    title =>
      JSON.parse(localStorage.getItem("backlog-quest:data:v2")).games.some(
        g => g.title === title + " (copia)"
      ),
    target.title
  );
  const duplicate = (await state()).games.find(g => g.title === target.title + " (copia)");
  assert.equal(duplicate.playthroughs.length, 0);
  assert.equal(duplicate.sessions, undefined);
  assert.notEqual(duplicate.copies[0].id, target.copies[0].id);
  await button("Archivar").click();
  await button("Restaurar del archivo").waitFor();
  assert.equal(await button("Activar misión").isDisabled(), true);
  await button("Restaurar del archivo").click();
  await button("Archivar").waitFor();
  await page.screenshot({ path: "artifacts/v3/phase4-detail.png", animations: "disabled" });
  await back();
  await search.fill(target.title);
  await button("Edición múltiple").click();
  await page.getByLabel("Seleccionar " + target.title, { exact: true }).check();
  await search.fill(duplicate.title);
  await button("Edición múltiple").waitFor();
  await search.fill(target.title);
  await button("Edición múltiple").click();
  await page.getByLabel("Seleccionar " + target.title, { exact: true }).check();
  await button("Quitar favoritos").click();
  await button("Deshacer").click();
  await waitState(
    id =>
      JSON.parse(localStorage.getItem("backlog-quest:data:v2")).games.find(g => g.id === id)
        .favorite === true,
    target.id
  );
  await search.fill("");
  await button("+ Juego").click();
  await dialog().getByLabel("Nombre", { exact: true }).fill("Prueba rápida fase 4");
  await dialog().getByRole("button", { name: "Crear", exact: true }).click();
  await dialog().waitFor({ state: "hidden" });
  await waitState(
    title =>
      JSON.parse(localStorage.getItem("backlog-quest:data:v2")).games.some(g => g.title === title),
    "Prueba rápida fase 4"
  );
  assert.equal(
    (await state()).games.find(g => g.title === "Prueba rápida fase 4").contents.length,
    1
  );
  await button("+ Juego").click();
  await dialog().getByLabel("Nombre", { exact: true }).fill("Prueba avanzada fase 4");
  await dialog().getByRole("button", { name: "Edición avanzada", exact: true }).click();
  await dialog().getByRole("tab").nth(1).click();
  await dialog()
    .getByRole("button", { name: /^\+ Agregar / })
    .click();
  assert.equal(
    (await state()).games.some(g => g.title === "Prueba avanzada fase 4"),
    false
  );
  await dialog().locator("select:visible").first().selectOption(seed.catalogs.platforms[0].id);
  await dialog().getByRole("button", { name: "Guardar y cerrar", exact: true }).click();
  assert.equal(
    (await state()).games.some(g => g.title === "Prueba avanzada fase 4"),
    false
  );
  await dialog().getByRole("tab", { name: "General" }).click();
  await dialog().getByText("Plantillas reutilizables", { exact: true }).click();
  await dialog().getByLabel("Nombre de plantilla").fill("Plantilla fase cuatro");
  await dialog().getByRole("button", { name: "Guardar borrador como plantilla" }).click();
  await dialog().getByRole("button", { name: "Crear actividad", exact: true }).click();
  await dialog().waitFor({ state: "hidden" });
  await waitState(
    title =>
      JSON.parse(localStorage.getItem("backlog-quest:data:v2")).games.some(g => g.title === title),
    "Prueba avanzada fase 4"
  );
  assert.equal(
    (await state()).games.find(g => g.title === "Prueba avanzada fase 4").copies.length,
    1
  );
  await button("+ Juego").click();
  await dialog().getByLabel("Nombre", { exact: true }).fill("Aplicar plantilla fase 4");
  await dialog().getByText("Plantillas reutilizables", { exact: true }).click();
  await dialog()
    .getByRole("combobox", { name: "Plantilla de actividad" })
    .selectOption({ label: "Plantilla fase cuatro" });
  await dialog().getByRole("button", { name: "Aplicar", exact: true }).click();
  await dialog().getByRole("button", { name: "Crear", exact: true }).click();
  await dialog().waitFor({ state: "hidden" });
  await waitState(
    title =>
      JSON.parse(localStorage.getItem("backlog-quest:data:v2")).games.some(g => g.title === title),
    "Aplicar plantilla fase 4"
  );
  assert.equal(
    (await state()).games.find(g => g.title === "Aplicar plantilla fase 4").copies.length,
    1
  );
  await go(0);
  await page.getByText("Personalizar inicio", { exact: true }).click();
  await page.getByLabel("Indicadores", { exact: true }).uncheck();
  await page.locator(".metric-grid").waitFor({ state: "hidden" });
  await go(6);
  const dl = page.waitForEvent("download");
  await button("Exportar JSON").click();
  const download = await dl;
  const path = await download.path();
  const exported = JSON.parse(await fs.readFile(path, "utf8"));
  assert.equal(exported.games.find(g => g.id === target.id).favorite, true);
  assert.ok(exported.games.find(g => g.id === target.id).cover);
  assert.equal(exported.preferences.activityTemplates.length, 1);
  assert.ok(!exported.preferences.dashboardModules.includes("metrics"));
  await page.reload();
  await page
    .locator("input[type=file][accept='application/json,.json']")
    .setInputFiles({
      name: "phase4-backup.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(exported)),
    });
  await button("Reemplazar datos").click();
  await page.getByRole("region", { name: "Revisar respaldo" }).waitFor({ state: "hidden" });
  await waitState(
    id =>
      JSON.parse(localStorage.getItem("backlog-quest:data:v2")).games.find(g => g.id === id)
        .favorite === true,
    target.id
  );
  await go(2);
  await open(target.title);
  await button("Quitar favorito").waitFor();
  await button("Quitar portada").waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "Fase 4: catálogo, portada, sesiones, archivo, duplicación, selección, deshacer, creación y respaldo verificados."
  );
} catch (error) {
  await page.screenshot({ path: "artifacts/v3/phase4-failure.png", animations: "disabled" });
  throw error;
} finally {
  await browser.close();
}
