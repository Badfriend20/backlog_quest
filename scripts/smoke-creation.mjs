import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { chromium } from "playwright";

const browser = await chromium.launch();
const base = "http://127.0.0.1:4173/";
const seed = JSON.parse(await fs.readFile("src/data/backlog.json", "utf8"));
const key = "backlog-quest:data:v2";
seed.preferences.activeView = "library";
seed.preferences.vocabularyProfile = "gaming";
seed.catalogs.platforms = [];
seed.catalogs.ownership = [];
seed.platforms = [];
const name = "Nuevo juego";
await fs.mkdir("artifacts/v3", { recursive: true });

async function verify(viewport) {
  const context = await browser.newContext({ viewport });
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
    assert.equal((await state()).games[0].contents.length, 0);
    await page.getByRole("button", { name: "Abrir " + name, exact: true }).click();
    await page.getByRole("button", { name: "+ Agregar copia", exact: true }).click();
    await createOption("+ Crear plataforma", "Nombre · plataforma", "Steam");
    await createOption("+ Crear propiedad", "Nombre · propiedad", "Propio");
    await createOption("+ Crear y vincular dispositivo", "Nombre · dispositivo", "Ally");
    assert.equal((await state()).platforms.length, 0);
    await page.screenshot({ path: `artifacts/v3/creation-copy-${viewport.width}.png` });
    await action("Guardar y cerrar").click();
    await modal().waitFor({ state: "hidden" });
    assert.equal((await state()).games[0].copies[0].library, "Steam");
    await page.getByRole("button", { name: "+ Agregar contenido", exact: true }).click();
    await modal().getByLabel("Nombre · contenido", { exact: true }).fill("Expansión");
    await action("Guardar y cerrar").click();
    await modal().waitFor({ state: "hidden" });
    await page.getByRole("button", { name: "+ Agregar copia", exact: true }).click();
    await createOption("+ Crear plataforma", "Nombre · plataforma", "No guardar");
    await action("Descartar").click();
    await modal().waitFor({ state: "hidden" });
    await page.getByRole("button", { name: "Gestionar partidas", exact: true }).click();
    await page.screenshot({ path: `artifacts/v3/execution-${viewport.width}.png` });
    await action("Iniciar").click();
    await modal().waitFor({ state: "hidden" });
    const started = await state();
    assert.equal(started.schemaVersion, 3);
    assert.equal(started.executions[0].execution.state, "active");
    assert.equal(started.executions[0].execution.scope.kind, "activity");
    assert.equal(started.games[0].playthroughs.length, 0);
    await page.reload();
    const persisted = await state();
    assert.equal(persisted.games[0].contents[0].title, "Expansión");
    assert.equal(persisted.games[0].copies.length, 1);
    assert.equal(persisted.catalogs.platforms.length, 1);
    assert.equal(persisted.platforms.length, 1);
    assert.equal(persisted.missions.length, 0);
    assert.equal(persisted.executions.length, 1);
    assert.equal(persisted.executions[0].execution.id, started.executions[0].execution.id);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}
try {
  await verify({ width: 1280, height: 800 });
  await verify({ width: 390, height: 844 });
  console.log(
    "Creación: alta mínima, relaciones, partida independiente, documento canónico y recarga aprobadas."
  );
} finally {
  await browser.close();
}
