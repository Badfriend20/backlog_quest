import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { chromium } from "playwright";

const browser = await chromium.launch({ headless: true });
const base = "http://127.0.0.1:4173/";
const profiles = [
  "videojuegos",
  "generico",
  "lectura",
  "aprendizaje",
  "proyectos",
  "personalizado-cocina",
];
await fs.mkdir("artifacts/v3", { recursive: true });
try {
  for (const profile of profiles) {
    const data = JSON.parse(
      await fs.readFile(`public/examples/backlog-quest-ejemplo-${profile}.json`, "utf8")
    );
    data.preferences.activeView = "dashboard";
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.addInitScript(value => {
      if (!localStorage.getItem("backlog-quest:data:v2"))
        localStorage.setItem("backlog-quest:data:v2", JSON.stringify(value));
    }, data);
    await page.goto(base);
    await page.locator("main h1").waitFor();
    const nav = page.locator(".sidebar nav");
    if (profile === "videojuegos") {
      for (let i = 0; i < 7; i++) {
        await nav.locator("button").nth(i).click();
        await page.screenshot({ path: `artifacts/v3/desktop-view-${i}.png` });
      }
    }
    await nav.locator("button").nth(2).click();
    const activity = data.games.find(game => !game.private);
    if (activity) {
      await page.getByRole("button", { name: `Abrir ${activity.title}`, exact: true }).click();
      await page.getByRole("heading", { name: activity.title, exact: true }).waitFor();
      await page.getByRole("button", { name: "← Volver", exact: true }).click();
      await page.getByRole("button", { name: `Abrir ${activity.title}`, exact: true }).waitFor();
    }
    if (profile === "videojuegos" && activity) {
      await page.getByRole("button", { name: "Contraer navegación" }).click();
      assert.equal(await page.locator(".sidebar").getAttribute("data-collapsed"), "true");
      await page.getByRole("button", { name: "Expandir navegación" }).click();
      const filterButton = page.getByRole("button", { name: /^Filtros/ });
      const filters = page.getByRole("dialog", { name: "Filtros" });
      const search = filters.getByRole("textbox", { name: "Buscar en biblioteca" });
      const closeFilters = async () => {
        await filters.getByRole("button", { name: "Ver resultados" }).click();
        await filters.waitFor({ state: "hidden" });
      };
      await filterButton.click();
      await search.fill(activity.title);
      await closeFilters();
      assert.equal(
        await page.locator(".library-active-query").textContent(),
        `«${activity.title}»`
      );
      await nav.locator("button").nth(1).click();
      await nav.locator("button").nth(2).click();
      await filterButton.click();
      assert.equal(await search.inputValue(), activity.title);
      await search.fill("");
      await closeFilters();
      await page.keyboard.press("Control+k");
      const global = page.getByRole("dialog", { name: "Buscar en biblioteca" });
      await global.waitFor();
      await global.locator("input").fill(activity.title);
      await global.getByRole("button", { name: activity.title, exact: true }).click();
      await page.getByRole("heading", { name: activity.title, exact: true }).waitFor();
      await page.getByRole("button", { name: "Editar juego", exact: true }).click();
      const editor = page.getByRole("dialog", { name: activity.title });
      await editor.waitFor();
      await page.goBack();
      await editor.waitFor({ state: "hidden" });
      await page.getByRole("heading", { name: activity.title, exact: true }).waitFor();
      await page.goBack();
      await page.getByRole("button", { name: `Abrir ${activity.title}`, exact: true }).waitFor();
    }
    await nav.locator("button").nth(3).click();
    await page.getByRole("button", { name: "Mensual", exact: true }).click();
    await page.getByRole("button", { name: "Siguiente", exact: true }).click();
    await page.screenshot({ path: `artifacts/v3/${profile}-desktop.png`, fullPage: true });
    assert.deepEqual(errors, [], `Errores de navegador en ${profile}`);
    await context.close();
  }
  const data = JSON.parse(
    await fs.readFile("public/examples/backlog-quest-ejemplo-videojuegos.json", "utf8")
  );
  for (const theme of ["midnight", "graphite", "forest", "light"]) {
    const themeContext = await browser.newContext({ viewport: { width: 1024, height: 768 } });
    const themePage = await themeContext.newPage();
    await themePage.addInitScript(
      value => localStorage.setItem("backlog-quest:data:v2", JSON.stringify(value)),
      { ...data, preferences: { ...data.preferences, theme, activeView: "library" } }
    );
    await themePage.goto(base);
    await themePage.locator("main h1").waitFor();
    await themePage.screenshot({ path: `artifacts/v3/theme-${theme}.png` });
    await themeContext.close();
  }
  data.preferences.activeView = "dashboard";
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  await page.addInitScript(value => {
    if (!localStorage.getItem("backlog-quest:data:v2"))
      localStorage.setItem("backlog-quest:data:v2", JSON.stringify(value));
  }, data);
  await page.goto(base);
  await page.locator(".mobile-bottom-nav").waitFor();
  await page.locator(".mobile-bottom-nav button").nth(4).click();
  const more = page.getByRole("dialog", { name: "Más secciones" });
  await more.waitFor();
  await more.getByRole("button", { name: "Historial", exact: true }).click();
  await page.getByRole("heading", { name: "Historial", exact: true, level: 1 }).waitFor();
  await page.locator(".mobile-bottom-nav button").nth(2).click();
  await page.getByRole("button", { name: "Filtros", exact: true }).click();
  await page.getByRole("dialog", { name: "Filtros" }).waitFor();
  await page.screenshot({ path: "artifacts/v3/mobile-filters.png", animations: "disabled" });
  await page.getByRole("button", { name: "Ver resultados", exact: true }).click();
  await page.getByRole("dialog", { name: "Filtros" }).waitFor({ state: "hidden" });
  const activity = data.games.find(game => !game.private);
  if (activity) {
    await page.getByRole("button", { name: `Abrir ${activity.title}`, exact: true }).click();
    await page.getByRole("heading", { name: activity.title, exact: true }).waitFor();
    await page.goBack();
    await page.getByRole("button", { name: `Abrir ${activity.title}`, exact: true }).waitFor();
  }
  await page.screenshot({ path: "artifacts/v3/mobile-library.png", fullPage: true });
  assert.ok(
    await page.evaluate(
      () => globalThis.document.documentElement.scrollWidth <= globalThis.window.innerWidth + 2
    ),
    "Desbordamiento horizontal móvil"
  );
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();
  await page.locator(".mobile-bottom-nav").waitFor();
  await page.screenshot({ path: "artifacts/v3/mobile-offline.png", fullPage: true });
  await context.close();
} finally {
  await browser.close();
}
