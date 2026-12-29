/* global document, innerWidth */
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { chromium } from "playwright";

const url = process.env.BQ_V5_URL ?? "http://127.0.0.1:4175/";
const output = "artifacts/v5/suggested-cover";
const cover =
  "data:image/png;base64," + (await readFile("v5/public/icons/icon-192.png")).toString("base64");
const titles = [
  "Aventura de prueba con un título extraordinariamente largo",
  "Juego sin portada",
  "Juego con imagen no disponible",
  "Privado no visible",
];
const context = "Tienda digital · Equipo portátil de prueba · Entorno Windows";
const fixture = {
  format: "backlog-quest-space",
  schemaVersion: 6,
  space: { id: "qa-suggestions", name: "Sugerencias sintéticas" },
  settings: {
    profile: "gaming",
    capabilities: ["planning", "resources", "accesses", "environments"],
    hidePrivateByDefault: true,
  },
  catalogs: {
    resources: [
      { id: "r1", name: "Equipo portátil de prueba", priority: "normal", environmentIds: ["win"] },
    ],
    environments: [{ id: "win", name: "Entorno Windows" }],
    platforms: [{ id: "shop", name: "Tienda digital", compatibility: { default: "allow" } }],
    accessMethods: [],
    slots: [],
  },
  activities: titles.map((title, i) => ({
    id: "a" + i,
    title,
    availability: "unrestricted",
    priority: i === 0 ? "critical" : "normal",
    ...(i === 0 || i === 3 ? { cover } : {}),
    ...(i === 2 ? { cover: "https://example.invalid/qa-suggestion.png" } : {}),
    ...(i === 3 ? { private: true } : {}),
    parts: [],
    accesses: [{ id: "access-" + i, platformId: "shop", availability: "available" }],
    executions: [],
    sessions: [],
  })),
  planning: { queue: titles.map((_, i) => ({ activityId: "a" + i, intent: "next" })) },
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
  await mkdir(output, { recursive: true });
  for (const width of [320, 384, 768]) {
    const ctx = await browser.newContext({ viewport: { width, height: 854 } });
    await ctx.route("https://example.invalid/**", route => route.abort());
    const page = await ctx.newPage();
    page.setDefaultTimeout(15000);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("dialog", d => d.accept());
    const b = (name, root = page) => root.getByRole("button", { name, exact: true });
    const dialog = () => page.getByRole("dialog");
    const go = async name => {
      await b(name, page.getByRole("navigation")).click();
      await page.getByRole("heading", { name, exact: true, level: 1 }).waitFor();
    };
    const cards = page.locator("article.suggested-card");
    const card = title => cards.filter({ has: page.getByText(title, { exact: true }) });
    await page.goto(url);
    await b("Configuración").click();
    await page.getByLabel("Importar respaldo v6").setInputFiles({
      name: "synthetic-suggestions.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(fixture)),
    });
    await b("Importar 1 espacios", dialog()).click();
    const geometry = async (stacked = width < 340) => {
      await cards.first().waitFor();
      const result = await cards.evaluateAll(
        (items, stacked) =>
          items.map(card => {
            const rect = selector => card.querySelector(selector).getBoundingClientRect();
            const cover = rect(".activity-cover");
            const copy = rect(".activity-identity-copy");
            const header = rect(".activity-identity");
            const priority = rect(".activity-identity-accessory select");
            const primary = rect(".suggested-card-actions > :nth-child(1)");
            const detail = rect(".suggested-card-actions > :nth-child(2)");
            const defer = rect(".suggested-card-actions > :nth-child(3)");
            return {
              portrait: Math.abs(cover.height / cover.width - 1.5) < 0.06,
              lateral: cover.right <= copy.left + 1,
              priority: stacked
                ? Math.abs(priority.width - header.width) < 2
                : Math.abs(priority.left - copy.left) < 2 &&
                  Math.abs(priority.right - copy.right) < 2,
              primary:
                Math.abs(primary.width - header.width) < 2 && primary.top >= header.bottom - 1,
              secondary:
                Math.abs(detail.width - defer.width) < 2 &&
                detail.right <= defer.left + 1 &&
                Math.abs(detail.top - defer.top) < 2 &&
                detail.top >= primary.bottom - 1,
              touch: [priority, primary, detail, defer].every(r => r.width >= 43 && r.height >= 43),
              noOverflow:
                card.scrollWidth <= card.clientWidth + 1 &&
                document.documentElement.scrollWidth <= innerWidth + 1,
            };
          }),
        stacked
      );
      assert.ok(
        result.every(r => Object.values(r).every(Boolean)),
        width + " " + JSON.stringify(result)
      );
    };
    const states = async () => {
      await cards.first().waitFor();
      assert.equal(await cards.count(), 3);
      for (const [i, state] of ["loaded", "missing", "error"].entries()) {
        const item = card(titles[i]);
        await item.scrollIntoViewIfNeeded();
        await item.locator('.activity-cover[data-state="' + state + '"]').waitFor();
        await item.getByText(context, { exact: true }).waitFor();
      }
      assert.equal(await cards.getByText(titles[3], { exact: true }).count(), 0);
    };
    const close = async () => {
      await b("Cerrar", dialog()).click();
      await dialog().waitFor({ state: "hidden" });
    };
    const checkActions = async () => {
      const item = card(titles[0]);
      await item.getByText("Por qué se sugiere", { exact: true }).click();
      await item.locator("details[open] li").first().waitFor();
      await item.getByText("Mover en Lista", { exact: true }).click();
      await b("Final " + titles[0], item).waitFor();
      await item.getByText("Mover en Lista", { exact: true }).click();
      await item.getByText("Por qué se sugiere", { exact: true }).click();
      await b("Preparar ejecución", item).click();
      await dialog().getByRole("heading", { name: "Crear ejecución", exact: true }).waitFor();
      assert.equal(await dialog().getByLabel("Recurso físico", { exact: true }).inputValue(), "r1");
      assert.equal(await dialog().getByLabel("Entorno", { exact: true }).inputValue(), "win");
      await close();
      await b("Ver detalle", item).click();
      await dialog().getByRole("heading", { name: titles[0], exact: true }).waitFor();
      await close();
    };

    await go("Inicio");
    await page.getByRole("heading", { name: "Próximos", exact: true }).waitFor();
    await states();
    await geometry();
    await card(titles[1]).screenshot({ path: output + "/" + width + "-inicio.png" });
    await checkActions();
    await card(titles[0]).getByRole("combobox").selectOption("high");
    await page.getByText("Prioridad actualizada.", { exact: true }).waitFor();
    await go("Lista");
    await b("Manual").click();
    await page.locator("article.queue-card:not(.suggested-card)").first().waitFor();
    // Normal list cards remain untouched.
    assert.equal(await page.locator("article.queue-card .activity-identity").count(), 0);
    await b("Sugerida").click();
    await states();
    await geometry();
    assert.equal(await card(titles[0]).getByRole("combobox").inputValue(), "high");
    await card(titles[1]).screenshot({ path: output + "/" + width + "-lista.png" });
    await checkActions();
    if (width === 384) {
      await b("Configuración").click();
      await page.getByLabel("Tamaño de texto").selectOption("2");
      await page.waitForFunction(() =>
        document.querySelector(".app")?.getAttribute("style")?.includes("--font-scale: 2")
      );
      await go("Inicio");
      await geometry(true);
      await go("Lista");
      // The queue page may retain the last display mode or restart in Manual.
      await b("Sugerida").click();
      await geometry(true);
    }
    await b("Aplazar", card(titles[2])).click();
    await dialog().getByRole("heading", { name: "Aplazar intención", exact: true }).waitFor();
    await b("Confirmar aplazamiento", dialog()).click();
    await dialog().waitFor({ state: "hidden" });
    await card(titles[2]).waitFor({ state: "detached" });
    assert.equal(await cards.count(), 2);
    await go("Inicio");
    await card(titles[1]).waitFor();
    assert.equal(await cards.count(), 2);
    await b("Aplazar", card(titles[1])).click();
    await card(titles[1]).waitFor({ state: "detached" });
    assert.equal(await cards.count(), 1);
    assert.deepEqual(errors, []);
    await ctx.close();
    console.log("Suggested cover:", width, "px; Inicio, Sugerida, covers, context, actions OK");
  }
} finally {
  await browser.close();
}
