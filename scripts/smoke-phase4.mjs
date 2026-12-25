import {
  installSpaceReader,
  projectSpaceForSmoke,
  packSmokeSpace,
} from "./space-smoke-helpers.mjs";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { Buffer } from "node:buffer";
import { chromium } from "playwright";

const browser = await chromium.launch();
const base = "http://127.0.0.1:4173/";
const seed = projectSpaceForSmoke(
  JSON.parse(await fs.readFile("public/examples/backlog-quest-ejemplo-videojuegos.json", "utf8"))
);
seed.preferences.activeView = "library";
const context = await browser.newContext({
  viewport: { width: 1280, height: 900 },
  acceptDownloads: true,
});
const page = await context.newPage();
await installSpaceReader(page);
const errors = [];
page.on("pageerror", error => errors.push(error.message));
let acceptConfirm = true;
page.on("dialog", dialog => (acceptConfirm ? dialog.accept() : dialog.dismiss()));
await page.addInitScript(value => {
  if (!localStorage.getItem("backlog-quest:data:v5"))
    localStorage.setItem("backlog-quest:data:v5", JSON.stringify(value));
}, packSmokeSpace(seed));
const state = () => page.evaluate(() => globalThis.readQuestSmoke("backlog-quest:data:v5"));
const button = name => page.getByRole("button", { name, exact: true });
const dialog = () => page.getByRole("dialog").last();
const startBulk = async () => {
  await button("Acciones rápidas").click();
  const actions = page.getByRole("dialog", { name: "Acciones rápidas" });
  await actions.getByRole("button", { name: "Edición múltiple" }).click();
  await actions.waitFor({ state: "hidden" });
};
const filterButton = page.getByRole("button", { name: /^Filtros/ });
const search = {
  async fill(value) {
    await filterButton.click();
    const panel = page.getByRole("dialog", { name: "Filtros" });
    await panel.getByRole("textbox", { name: "Buscar en biblioteca" }).fill(value);
    await panel.getByRole("button", { name: "Ver resultados" }).click();
    await panel.waitFor({ state: "hidden" });
  },
  waitFor: () => filterButton.waitFor(),
};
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
  await page.getByLabel("Portada local").setInputFiles({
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
      (globalThis.readQuestSmoke("backlog-quest:data:v5").games.find(g => g.id === id).sessions
        ?.length ?? 0) === n,
    { id: target.id, n: beforeSessions + 1 }
  );
  await button("Duplicar sin historial").click();
  await waitState(
    title =>
      globalThis
        .readQuestSmoke("backlog-quest:data:v5")
        .games.some(g => g.title === title + " (copia)"),
    target.title
  );
  const duplicate = (await state()).games.find(g => g.title === target.title + " (copia)");
  assert.equal(duplicate.playthroughs.length, 0);
  assert.equal(duplicate.sessions, undefined);
  assert.notEqual(duplicate.copies[0].id, target.copies[0].id);
  await button("Archivar").click();
  await button("Restaurar del archivo").waitFor();
  await button("Gestionar partidas").click();
  assert.equal(
    await dialog().getByRole("button", { name: "Iniciar", exact: true }).isDisabled(),
    true
  );
  await dialog().getByRole("button", { name: "Cancelar", exact: true }).click();
  await button("Restaurar del archivo").click();
  await button("Archivar").waitFor();
  await page.screenshot({ path: "artifacts/v3/phase4-detail.png", animations: "disabled" });
  await back();
  await search.fill(target.title);
  await startBulk();
  await page.getByLabel("Seleccionar " + target.title, { exact: true }).check();
  await search.fill(duplicate.title);
  await button("Cancelar selección").waitFor({ state: "hidden" });
  await search.fill(target.title);
  await startBulk();
  await page.getByLabel("Seleccionar " + target.title, { exact: true }).check();
  await button("Editar selección").click();
  await page
    .getByRole("dialog", { name: "Editar selección" })
    .getByRole("button", { name: "Quitar favoritos", exact: true })
    .click();
  await page.getByRole("dialog", { name: "Editar selección" }).waitFor({ state: "hidden" });
  await button("Deshacer").click();
  await waitState(
    id =>
      globalThis.readQuestSmoke("backlog-quest:data:v5").games.find(g => g.id === id).favorite ===
      true,
    target.id
  );
  await search.fill("");
  await button("+ Juego").click();
  await dialog().getByLabel("Nombre", { exact: true }).fill("Prueba rápida fase 4");
  await dialog().getByRole("button", { name: "Crear", exact: true }).click();
  await dialog().waitFor({ state: "hidden" });
  await waitState(
    title => globalThis.readQuestSmoke("backlog-quest:data:v5").games.some(g => g.title === title),
    "Prueba rápida fase 4"
  );
  assert.equal(
    (await state()).games.find(g => g.title === "Prueba rápida fase 4").contents.length,
    0
  );
  await button("+ Juego").click();
  await dialog().getByLabel("Nombre", { exact: true }).fill("Prueba avanzada fase 4");
  await dialog().getByRole("button", { name: "Más datos", exact: true }).click();
  await dialog().getByRole("tab").nth(1).click();
  await dialog()
    .getByRole("button", { name: /^\+ Agregar / })
    .click();
  assert.equal(
    (await state()).games.some(g => g.title === "Prueba avanzada fase 4"),
    false
  );
  await dialog().locator("select:visible").first().selectOption(seed.catalogs.platforms[0].id);
  await dialog().getByRole("button", { name: "Listo", exact: true }).click();
  assert.equal(
    (await state()).games.some(g => g.title === "Prueba avanzada fase 4"),
    false
  );
  await dialog().getByRole("button", { name: "Crear", exact: true }).click();
  await dialog().waitFor({ state: "hidden" });
  await waitState(
    title => globalThis.readQuestSmoke("backlog-quest:data:v5").games.some(g => g.title === title),
    "Prueba avanzada fase 4"
  );
  assert.equal(
    (await state()).games.find(g => g.title === "Prueba avanzada fase 4").copies.length,
    1
  );
  await open("Prueba avanzada fase 4");
  await button("Editar juego").click();
  await dialog().getByText("Plantillas reutilizables", { exact: true }).click();
  await dialog().getByLabel("Nombre de plantilla").fill("Plantilla fase cuatro");
  await dialog().getByRole("button", { name: "Guardar configuración como plantilla" }).click();
  await dialog().getByRole("button", { name: "Cancelar", exact: true }).click();
  await dialog().waitFor({ state: "hidden" });
  await back();
  await search.fill("");
  await button("+ Juego").click();
  await dialog().getByLabel("Nombre", { exact: true }).fill("Aplicar plantilla fase 4");
  await dialog().getByRole("button", { name: "Más datos", exact: true }).click();
  await dialog().getByText("Plantillas reutilizables", { exact: true }).click();
  await dialog()
    .getByRole("combobox", { name: "Plantilla de actividad" })
    .selectOption({ label: "Plantilla fase cuatro" });
  await dialog().getByRole("button", { name: "Aplicar", exact: true }).click();
  await dialog().getByRole("button", { name: "Crear", exact: true }).click();
  await dialog().waitFor({ state: "hidden" });
  await waitState(
    title => globalThis.readQuestSmoke("backlog-quest:data:v5").games.some(g => g.title === title),
    "Aplicar plantilla fase 4"
  );
  assert.equal(
    (await state()).games.find(g => g.title === "Aplicar plantilla fase 4").copies.length,
    1
  );
  // Relation editing is exercised on the duplicate, not the original.
  await open(duplicate.title);
  await button("Editar juego").click();
  await dialog()
    .getByRole("tab", { name: /^Contenidos/ })
    .click();
  await dialog().getByRole("button", { name: "Duplicar contenido", exact: true }).first().click();
  await dialog().getByRole("button", { name: "Listo", exact: true }).click();
  assert.equal(
    (await state()).games.find(g => g.id === duplicate.id).contents.length,
    duplicate.contents.length
  );
  await page.evaluate(() => {
    const animate = globalThis.Element.prototype.animate;
    globalThis.Element.prototype.animate = function (frames, options) {
      if (this.matches("[data-reorder-id]")) this.dataset.reorderAnimated = "true";
      return animate.call(this, frames, options);
    };
  });
  await dialog().getByRole("button", { name: "Subir", exact: true }).last().click();
  await dialog().locator("[data-reorder-animated]").first().waitFor();
  await dialog().getByRole("tab").nth(1).click();
  await dialog()
    .getByRole("button", { name: /^Duplicar / })
    .first()
    .click();
  await dialog().getByRole("button", { name: "Listo", exact: true }).click();
  assert.equal(
    (await state()).games.find(g => g.id === duplicate.id).copies.length,
    duplicate.copies.length
  );
  await dialog().getByRole("button", { name: "Bajar", exact: true }).first().click();
  await dialog().getByRole("button", { name: "Guardar cambios", exact: true }).click();
  await dialog().waitFor({ state: "hidden" });
  await waitState(
    ({ id, copies, contents }) => {
      const activity = globalThis
        .readQuestSmoke("backlog-quest:data:v5")
        .games.find(g => g.id === id);
      return activity.copies.length === copies && activity.contents.length === contents;
    },
    {
      id: duplicate.id,
      copies: duplicate.copies.length + 1,
      contents: duplicate.contents.length + 1,
    }
  );
  await button("Editar juego").click();
  await dialog().getByRole("tab", { name: "General", exact: true }).click();
  await dialog().getByLabel("Nombre", { exact: true }).fill("No guardar este título");
  acceptConfirm = false;
  await dialog().getByRole("button", { name: "Cancelar", exact: true }).click();
  assert.equal(await dialog().isVisible(), true);
  acceptConfirm = true;
  await dialog().getByRole("button", { name: "Cancelar", exact: true }).click();
  await dialog().waitFor({ state: "hidden" });
  assert.equal((await state()).games.find(g => g.id === duplicate.id).title, duplicate.title);
  await back();
  await open(target.title);
  await button("Gestionar partidas").click();
  await dialog().getByText("Agenda (opcional)", { exact: true }).click();
  await dialog().getByRole("button", { name: "+ Agregar franja", exact: true }).click();
  await dialog().getByRole("button", { name: "Lunes", exact: true }).click();
  await dialog().getByText("Plantillas de planificación", { exact: true }).click();
  await dialog().getByLabel("Duración mínima (min)", { exact: true }).fill("45");
  await dialog().getByLabel("Duración máxima (min)", { exact: true }).fill("75");
  await dialog().getByLabel("Guardar como", { exact: true }).fill("Horario de prueba");
  const groupCount = await dialog().locator(".mission-schedule-row").count();
  await dialog().getByRole("button", { name: "Guardar plantilla", exact: true }).click();
  await dialog().getByLabel("Duración mínima (min)", { exact: true }).fill("20");
  await dialog()
    .getByRole("button", { name: /^Eliminar franja/ })
    .first()
    .click();
  await dialog()
    .getByRole("combobox", { name: "Plantilla de misión" })
    .selectOption({ label: "Horario de prueba" });
  await dialog().getByRole("button", { name: "Aplicar horario y objetivo", exact: true }).click();
  assert.equal(
    await dialog().getByLabel("Duración mínima (min)", { exact: true }).inputValue(),
    "45"
  );
  assert.equal(await dialog().locator(".mission-schedule-row").count(), groupCount);
  await page.screenshot({
    path: "artifacts/v3/phase4-mission-template.png",
    animations: "disabled",
  });
  await dialog().getByRole("button", { name: "Cancelar", exact: true }).click();
  await dialog().waitFor({ state: "hidden" });
  await back();
  await go(0);
  await button("Personalizar inicio").click();
  await page.getByLabel("Indicadores", { exact: true }).uncheck();
  await page.locator(".metric-grid").waitFor({ state: "hidden" });
  await page.keyboard.press("Escape");
  await dialog().waitFor({ state: "hidden" });
  await go(6);
  await button("Importar y exportar respaldo").click();
  const dl = page.waitForEvent("download");
  await button("Exportar JSON").click();
  const download = await dl;
  const path = await download.path();
  const exportedDocument = JSON.parse(await fs.readFile(path, "utf8"));
  const exported = projectSpaceForSmoke(exportedDocument);
  assert.equal(exported.games.find(g => g.id === target.id).favorite, true);
  assert.ok(exported.games.find(g => g.id === target.id).cover);
  assert.equal(exported.preferences.activityTemplates.length, 1);
  assert.equal(exported.preferences.missionTemplates.length, 1);
  assert.ok(!exported.preferences.dashboardModules.includes("metrics"));
  await page.reload();
  await page.getByTestId("full-backup-input").setInputFiles({
    name: "phase4-backup.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(exportedDocument)),
  });
  await button("Reemplazar datos").click();
  await page.getByRole("region", { name: "Revisar respaldo" }).waitFor({ state: "hidden" });
  await waitState(
    id =>
      globalThis.readQuestSmoke("backlog-quest:data:v5").games.find(g => g.id === id).favorite ===
      true,
    target.id
  );
  await go(2);
  await open(target.title);
  await button("Quitar favorito").waitFor();
  await button("Quitar portada").waitFor();
  await back();
  await button("+ Juego").click();
  await dialog().getByRole("button", { name: "Más datos", exact: true }).click();
  await dialog().getByText("Plantillas reutilizables", { exact: true }).click();
  await dialog()
    .getByRole("combobox", { name: "Plantilla de actividad" })
    .selectOption({ label: "Plantilla fase cuatro" });
  await dialog().getByRole("button", { name: "Eliminar plantilla", exact: true }).click();
  await waitState(
    () =>
      globalThis.readQuestSmoke("backlog-quest:data:v5").preferences.activityTemplates.length === 0
  );
  await dialog().getByRole("button", { name: "Cancelar", exact: true }).click();
  await dialog().waitFor({ state: "hidden" });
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
