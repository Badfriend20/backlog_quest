import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { chromium } from "playwright";

const browser = await chromium.launch();
const base = "http://127.0.0.1:4173/";
const seed = JSON.parse(await fs.readFile("src/data/backlog.json", "utf8"));
const key = "backlog-quest:data:v5";
seed.settings.activeView = "library";
seed.settings.vocabularyProfile = "gaming";
seed.catalogs.channels = [];
seed.catalogs.accessMethods = [];
seed.catalogs.resources = [];
const name = "Nuevo juego";
await fs.mkdir("artifacts/v3", { recursive: true });

async function verify(viewport) {
  const context = await browser.newContext({ viewport, serviceWorkers: "block" });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("dialog", dialog => dialog.accept());
  await page.addInitScript(
    ({ key, seed }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(seed));
    },
    { key, seed }
  );
  const state = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), key);
  const modal = () => page.getByRole("dialog").last();
  const action = name => modal().getByRole("button", { name, exact: true });
  const createOption = async (name, label, value) => {
    await action(name).click();
    await modal().getByLabel(label, { exact: true }).fill(value);
    await action("Agregar").click();
  };
  try {
    await page.goto(base);
    await page.getByRole("button", { name: "+ Juego", exact: true }).click();
    await modal().getByLabel("Nombre", { exact: true }).fill(name);
    await action("Crear").click();
    await modal().waitFor({ state: "hidden" });
    assert.equal((await state()).activities[0].contents.length, 0);
    await page.getByRole("button", { name: "Abrir " + name, exact: true }).click();
    await page.getByRole("button", { name: "+ Agregar copia", exact: true }).click();
    await createOption("+ Crear plataforma", "Nombre · plataforma", "Steam");
    await createOption("+ Crear propiedad", "Nombre · propiedad", "Propio");
    await createOption("+ Crear y vincular dispositivo", "Nombre · dispositivo", "Ally");
    assert.equal((await state()).catalogs.resources.length, 0);
    await page.screenshot({ path: `artifacts/v3/creation-copy-${viewport.width}.png` });
    await action("Guardar y cerrar").click();
    await modal().waitFor({ state: "hidden" });
    assert.equal(
      (await state()).activities[0].accesses[0].channelId,
      (await state()).catalogs.channels[0].id
    );
    await page.getByRole("button", { name: "+ Agregar contenido", exact: true }).click();
    await modal().getByLabel("Nombre · contenido", { exact: true }).fill("Expansión");
    await action("Guardar y cerrar").click();
    await modal().waitFor({ state: "hidden" });
    await page.getByRole("button", { name: "+ Agregar copia", exact: true }).click();
    await createOption("+ Crear plataforma", "Nombre · plataforma", "No guardar");
    await action("Descartar").click();
    await modal().waitFor({ state: "hidden" });
    await page.getByRole("button", { name: "+ Agregar copia", exact: true }).click();
    await createOption("+ Crear plataforma", "Nombre · plataforma", "Xbox");
    await modal().getByLabel("Propiedad", { exact: true }).selectOption("Propio");
    await createOption("+ Crear y vincular dispositivo", "Nombre · dispositivo", "Bazzite");
    await action("Guardar y cerrar").click();
    await modal().waitFor({ state: "hidden" });
    const beforeStart = await state();
    const steamChannel = beforeStart.catalogs.channels.find(item => item.name === "Steam");
    const xboxChannel = beforeStart.catalogs.channels.find(item => item.name === "Xbox");
    const steam = beforeStart.activities[0].accesses.find(
      item => item.channelId === steamChannel.id
    );
    const xbox = beforeStart.activities[0].accesses.find(item => item.channelId === xboxChannel.id);
    const ally = beforeStart.catalogs.resources.find(item => item.name === "Ally");
    const bazzite = beforeStart.catalogs.resources.find(item => item.name === "Bazzite");
    await page.getByRole("button", { name: "Gestionar partidas", exact: true }).click();
    await page.screenshot({ path: `artifacts/v3/execution-${viewport.width}.png` });
    await modal().getByLabel("Copia (opcional)", { exact: true }).selectOption(steam.id);
    await modal().locator("#mission-device").selectOption(ally.id);
    await action("Iniciar").click();
    await modal().waitFor({ state: "hidden" });
    const started = await state();
    assert.equal(started.schemaVersion, 5);
    assert.equal(started.activities[0].journeys[0].state, "active");
    assert.equal(started.activities[0].journeys[0].scope.kind, "activity");
    assert.ok(!("playthroughs" in started.activities[0]));
    const nav = page.getByRole("navigation", {
      name: viewport.width < 760 ? "Accesos principales" : "Navegación principal",
    });
    await nav.getByRole("button", { name: "Inicio", exact: true }).click();
    await page.getByRole("button", { name: "Editar misión", exact: true }).click();
    await modal().locator("#mission-device").selectOption(bazzite.id);
    await modal()
      .getByText("Bazzite no está habilitado para Steam. Elige cómo resolverlo.")
      .waitFor();
    assert.equal(await action("Guardar cambios").isDisabled(), true);
    await page.screenshot({ path: `artifacts/v3/execution-device-conflict-${viewport.width}.png` });
    await action("Usar Xbox · Propio").click();
    assert.equal(await action("Guardar cambios").isEnabled(), true);
    await action("Guardar cambios").click();
    await modal().waitFor({ state: "hidden" });
    await page.reload();
    const persisted = await state();
    assert.equal(persisted.activities[0].contents[0].title, "Expansión");
    assert.equal(persisted.activities[0].accesses.length, 2);
    assert.equal(persisted.catalogs.channels.length, 2);
    assert.equal(persisted.catalogs.resources.length, 2);
    assert.deepEqual(persisted.activities[0].journeys[0].context, {
      accessId: xbox.id,
      resourceId: bazzite.id,
    });
    assert.deepEqual(persisted.activities[0].journeys[0].previousContexts, []);
    assert.ok(!persisted.pendingConversion);
    assert.equal(persisted.activities[0].journeys.length, 1);
    assert.equal(persisted.activities[0].journeys[0].id, started.activities[0].journeys[0].id);
    await page.getByRole("button", { name: /Administrar espacios ·/ }).click();
    await page.getByRole("button", { name: "Nuevo espacio", exact: true }).click();
    await modal().getByLabel("Nombre del espacio").fill("Mis libros");
    await modal().getByLabel("¿Qué quieres organizar?").selectOption("reading");
    await page.screenshot({ path: `artifacts/v3/new-workspace-${viewport.width}.png` });
    await action("Crear y abrir espacio").click();
    await page.getByRole("button", { name: "Administrar espacios · Mis libros" }).waitFor();
    const newDoc = await page.evaluate(key => {
      const id = sessionStorage.getItem("backlog-quest:active-workspace:v5");
      return JSON.parse(localStorage.getItem(key + ":" + id));
    }, key);
    assert.equal(newDoc.schemaVersion, 5);
    assert.equal(newDoc.settings.vocabularyProfile, "reading");
    assert.equal(newDoc.activities.length, 0);
    assert.equal(newDoc.catalogs.channels.length, 0);
    assert.equal(newDoc.catalogs.resources.length, 0);
    assert.equal(newDoc.activities.flatMap(item => item.journeys).length, 0);
    assert.ok(!newDoc.pendingConversion);
    assert.equal(
      (await state()).activities[0].journeys[0].id,
      started.activities[0].journeys[0].id
    );
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}
try {
  await verify({ width: 1280, height: 800 });
  await verify({ width: 390, height: 844 });
  console.log(
    "Creación: alta mínima, relaciones, corrección de dispositivo, documento canónico y recarga aprobadas."
  );
} finally {
  await browser.close();
}
