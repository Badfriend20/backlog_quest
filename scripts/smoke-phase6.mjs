import {
  installSpaceReader,
  projectSpaceForSmoke,
  packSmokeSpace,
} from "./space-smoke-helpers.mjs";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { chromium } from "playwright";
const browser = await chromium.launch();
const base = "http://127.0.0.1:4173/";
const file = profile => "public/examples/backlog-quest-ejemplo-" + profile + ".json";
const seed = projectSpaceForSmoke(JSON.parse(await fs.readFile(file("videojuegos"), "utf8")));
seed.preferences.activeView = "library";
seed.preferences.smartCollections = [
  {
    id: "legacy",
    name: "Colección anterior",
    filters: {
      query: "histórica",
      status: "Todos",
      priority: "Todas",
      device: "Todos",
      channel: "Todos",
      favoriteOnly: false,
      showArchived: false,
      showPrivate: false,
      tag: "",
      content: "",
      order: "unfinished-title",
    },
  },
];
const target = seed.games.find(g => !g.private && g.playthroughs.length);
const secret = seed.games.find(g => g.private);
secret.playthroughs = [
  {
    ...target.playthroughs[0],
    id: "secret-history",
    copyId: secret.copies[0].id,
    contentId: secret.contents[0].id,
    deviceId: secret.copies[0].deviceIds[0],
    finishedAt: "2026-04-15",
    status: "Terminado",
  },
];
target.playthroughs = [
  {
    ...target.playthroughs[0],
    finishedAt: "2026-04-10",
    status: "Terminado",
    platform: "Canal histórico de prueba",
    device: "Recurso histórico de prueba",
    notes: '=1+1, "texto"',
  },
];
target.sessions = [{ id: "real", date: "2026-04-10", minutes: 90, notes: "real" }];
const context = await browser.newContext({
  viewport: { width: 1280, height: 900 },
  acceptDownloads: true,
  colorScheme: "dark",
});
const page = await context.newPage();
await installSpaceReader(page);
const errors = [];
page.on("pageerror", e => errors.push(e.message));
page.on("dialog", d => d.accept());
async function install(p, data) {
  await p.addInitScript(value => {
    if (!localStorage.getItem("backlog-quest:data:v5"))
      localStorage.setItem("backlog-quest:data:v5", JSON.stringify(value));
  }, packSmokeSpace(data));
}
await install(page, seed);
const state = () => page.evaluate(() => globalThis.readQuestSmoke("backlog-quest:data:v5"));
const button = name => page.getByRole("button", { name, exact: true });
const go = async i => page.locator(".sidebar nav button").nth(i).click();
try {
  await page.goto(base);
  const filterPanel = page.getByRole("dialog", { name: "Filtros" });
  const openFilters = () => page.getByRole("button", { name: /^Filtros/ }).click();
  const closeFilters = async () => {
    await filterPanel.getByRole("button", { name: "Ver resultados" }).click();
    await filterPanel.waitFor({ state: "hidden" });
  };
  const search = filterPanel.getByRole("textbox", { name: "Buscar en biblioteca" });
  const fillSearch = async value => {
    await openFilters();
    await search.fill(value);
    await closeFilters();
  };
  await fillSearch(target.title);
  const count = (await state()).games.length;
  assert.equal(await button("Colecciones inteligentes").count(), 0);
  const legacy = (await state()).preferences.smartCollections;
  assert.equal(legacy[0].id, "legacy");
  assert.equal(legacy[0].filters.query, "histórica");
  await fillSearch("");
  await page.reload();
  assert.deepEqual((await state()).preferences.smartCollections, legacy);
  assert.equal((await state()).games.length, count);
  await go(4);
  await page.getByPlaceholder("Buscar en el historial").fill(target.title);
  await page
    .getByRole("combobox", { name: "Plataforma histórico", exact: true })
    .selectOption("Canal histórico de prueba");
  await page.getByLabel("Desde", { exact: true }).fill("2026-04-01");
  await page.getByLabel("Hasta", { exact: true }).fill("2026-04-30");
  await page.getByRole("heading", { name: "2026-04", exact: true }).waitFor();
  assert.equal(await page.locator(".table-wrap tbody tr").count(), 1);
  await page
    .locator(".table-wrap")
    .getByRole("button", { name: "Ver partida", exact: true })
    .click();
  const journey = page.getByRole("dialog");
  await journey.getByText("Recurso histórico de prueba", { exact: true }).waitFor();
  await journey.getByRole("button", { name: "Cerrar", exact: true }).last().click();
  await journey.waitFor({ state: "hidden" });
  const downloadCsv = page.waitForEvent("download");
  await button("Exportar historial CSV").click();
  const csv = await fs.readFile(await (await downloadCsv).path(), "utf8");
  assert.ok(csv.includes("Canal histórico de prueba"));
  assert.ok(csv.includes("'=1+1"));
  assert.ok(!csv.includes(secret.title));
  assert.ok(csv.startsWith("\uFEFF"));
  await page.screenshot({ path: "artifacts/v3/phase6-history.png", animations: "disabled" });
  await go(6);
  await page.getByRole("button", { name: "Acciones rápidas", exact: true }).waitFor();
  assert.equal(
    await page.getByRole("button", { name: "Acciones rápidas", exact: true }).innerText(),
    "Acciones"
  );
  await page.getByRole("button", { name: "Acciones rápidas", exact: true }).click();
  await page.getByRole("dialog", { name: "Acciones rápidas", exact: true }).waitFor();
  await page.keyboard.press("Escape");
  await page
    .getByRole("dialog", { name: "Acciones rápidas", exact: true })
    .waitFor({ state: "hidden" });
  await page.getByPlaceholder("Tema, respaldo, privacidad…").fill("automático");
  await button("Apariencia y temas").click();
  await page.getByRole("button", { name: /^Automático/ }).click();
  await page.waitForFunction(
    () => globalThis.document.querySelector(".app-shell").style.colorScheme === "dark"
  );
  await page.emulateMedia({ colorScheme: "light" });
  await page.waitForFunction(
    () => globalThis.document.querySelector(".app-shell").style.colorScheme === "light"
  );
  await page.getByLabel("Nombre del tema", { exact: true }).fill("Paleta prueba");
  await button("Guardar paleta actual").click();
  await page.waitForFunction(
    () => globalThis.readQuestSmoke("backlog-quest:data:v5").preferences.savedThemes?.length === 1
  );
  await button("Aplicar tema").click();
  await page.waitForFunction(
    () => globalThis.readQuestSmoke("backlog-quest:data:v5").preferences.theme === "custom"
  );
  await button("Duplicar tema").click();
  await page.waitForFunction(
    () => globalThis.readQuestSmoke("backlog-quest:data:v5").preferences.savedThemes?.length === 2
  );
  await page.getByLabel("Nombre del tema", { exact: true }).fill("Paleta alternativa");
  await button("Renombrar tema").click();
  const downloadTheme = page.waitForEvent("download");
  await button("Exportar tema JSON").click();
  const theme = await fs.readFile(await (await downloadTheme).path(), "utf8");
  await page.getByLabel("Importar tema JSON").setInputFiles({
    name: "palette.json",
    mimeType: "application/json",
    buffer: Buffer.from(theme),
  });
  await page
    .getByRole("heading", { name: "Vista previa: Paleta alternativa", exact: true })
    .waitFor();
  await button("Guardar como nuevo tema").click();
  await page
    .getByText("Usa un nombre de tema único de 1 a 80 caracteres.", { exact: true })
    .waitFor();
  await page.getByLabel("Nombre del tema", { exact: true }).fill("Paleta importada");
  await button("Guardar como nuevo tema").click();
  await page.waitForFunction(
    () => globalThis.readQuestSmoke("backlog-quest:data:v5").preferences.savedThemes.length === 3
  );
  await button("Eliminar tema").click();
  await page.waitForFunction(
    () => globalThis.readQuestSmoke("backlog-quest:data:v5").preferences.savedThemes.length === 2
  );
  await button("Volver a configuración").click();
  await page.getByPlaceholder("Tema, respaldo, privacidad…").fill("tamaño texto");
  await button("Presentación").click();
  await page.getByLabel("Tamaño de texto").selectOption("1.2");
  await page.getByLabel("Movimiento").selectOption("reduced");
  await page.reload();
  await page.waitForFunction(
    () =>
      globalThis.document.documentElement.style.fontSize === "120%" &&
      globalThis.document.querySelector(".app-shell").classList.contains("reduce-motion")
  );
  assert.equal((await state()).preferences.savedThemes.length, 2);
  assert.deepEqual((await state()).preferences.smartCollections, legacy);
  await page.screenshot({ path: "artifacts/v3/phase6-settings.png", animations: "disabled" });
  assert.deepEqual(errors, []);
  await context.close();
  const profiles = [
    ["videojuegos", "Juego", "juego", "copias", "partidas"],
    ["generico", "Actividad", "actividad", "modalidades", "recorridos"],
    ["lectura", "Libro", "libro", "ediciones", "lecturas"],
    ["aprendizaje", "Curso", "curso", "modalidades", "recorridos"],
    ["proyectos", "Proyecto", "proyecto", "enfoques", "ciclos"],
    ["personalizado-cocina", null, null, null, null],
  ];
  for (const [profile, capital, singular, variants, journeys] of profiles) {
    const data = projectSpaceForSmoke(JSON.parse(await fs.readFile(file(profile), "utf8")));
    data.preferences.activeView = "library";
    const custom = data.preferences.customVocabulary;
    const noun = singular ?? custom.activity,
      heading = capital ?? noun[0].toUpperCase() + noun.slice(1);
    const variantPlural = variants ?? custom.variants ?? "modalidades",
      journeyPlural = journeys ?? custom.journeys ?? "recorridos";
    const ctx = await browser.newContext({ viewport: { width: 1024, height: 800 } });
    const p = await ctx.newPage();
    await installSpaceReader(p);
    await install(p, data);
    await p.goto(base);
    await p.getByRole("button", { name: "+ " + heading, exact: true }).click();
    const modal = p.getByRole("dialog");
    await modal.getByRole("heading", { name: "Agregar " + noun, exact: true }).waitFor();
    await modal.getByPlaceholder("Nombre de " + noun, { exact: true }).fill("Registro fase seis");
    await modal.getByRole("button", { name: "Más datos", exact: true }).click();
    assert.ok(
      (await modal.getByRole("tab").nth(1).textContent())
        .toLowerCase()
        .includes(variantPlural.toLowerCase())
    );
    await modal.getByRole("button", { name: "Crear", exact: true }).click();
    await p.waitForFunction(
      title =>
        globalThis.readQuestSmoke("backlog-quest:data:v5").games.some(g => g.title === title),
      "Registro fase seis"
    );
    const after = await p.evaluate(() => globalThis.readQuestSmoke("backlog-quest:data:v5"));
    assert.equal(after.games.find(g => g.title === "Registro fase seis").type, heading);
    assert.ok(data.games.every(g => after.games.some(a => a.id === g.id)));
    assert.equal(after.games.find(g => g.title === "Registro fase seis").contents.length, 0);
    const view = p.getByRole("dialog");
    const target = data.games.find(game => !game.private && !game.archived);
    await p.getByRole("button", { name: "Abrir " + target.title, exact: true }).click();
    await p.getByRole("button", { name: "Editar " + noun, exact: true }).click();
    assert.ok(
      (await view.getByRole("tab").nth(3).textContent())
        .toLowerCase()
        .includes(journeyPlural.toLowerCase())
    );
    await ctx.close();
  }
  console.log(
    "Fase 6: compatibilidad de respaldos, historial, CSV, temas, preferencias y seis perfiles aprobados."
  );
} catch (err) {
  await page
    .screenshot({ path: "artifacts/v3/phase6-failure.png", animations: "disabled" })
    .catch(() => {});
  throw err;
} finally {
  await browser.close();
}
