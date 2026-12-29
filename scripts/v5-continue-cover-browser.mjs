/* global document, innerWidth */
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { chromium } from "playwright";

const url = process.env.BQ_V5_URL ?? "http://127.0.0.1:4175/";
const cover =
  "data:image/png;base64," + (await readFile("v5/public/icons/icon-192.png")).toString("base64");
const titles = [
  "Aventura de prueba con portada y un título extraordinariamente largo para comprobar el ajuste",
  "Partida sin portada",
  "Partida con imagen no disponible",
];
const fixture = {
  format: "backlog-quest-space",
  schemaVersion: 6,
  space: { id: "qa-continue-cover", name: "Portadas sintéticas" },
  settings: { profile: "gaming", capabilities: ["planning"], hidePrivateByDefault: true },
  catalogs: { resources: [], environments: [], platforms: [], accessMethods: [], slots: [] },
  activities: [...titles, "Privado no visible"].map((title, i) => ({
    id: "cover-" + i,
    title,
    availability: "unrestricted",
    priority: "normal",
    ...(i === 0 || i === 3 ? { cover } : {}),
    ...(i === 2 ? { cover: "https://example.invalid/qa-cover.png" } : {}),
    ...(i === 3 ? { private: true } : {}),
    parts: [],
    accesses: [],
    sessions: [],
    executions: [
      {
        id: "execution-" + i,
        scope: { kind: "activity" },
        context: {},
        state: i === 1 ? "paused" : "active",
        previousContexts: [],
        notes: "Ejecución de prueba " + i,
        snapshot: { activityTitle: title },
        startedOn: "2026-12-01",
      },
    ],
  })),
  planning: { queue: [] },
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
  await mkdir("artifacts/v5/continue-cover", { recursive: true });
  for (const width of [320, 360, 384, 768]) {
    const ctx = await browser.newContext({ viewport: { width, height: 854 } });
    await ctx.route("https://example.invalid/**", route => route.abort());
    const page = await ctx.newPage();
    page.setDefaultTimeout(15000);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    const b = (name, root = page) => root.getByRole("button", { name, exact: true });
    await page.goto(url);
    await b("Configuración").click();
    await page.getByLabel("Importar respaldo v6").setInputFiles({
      name: "synthetic-continue.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(fixture)),
    });
    await b("Importar 1 espacios", page.getByRole("dialog")).click();
    const nav = name => b(name, page.getByRole("navigation"));
    await nav("Inicio").click();
    const panel = page
      .locator("section.panel")
      .filter({ has: page.getByRole("heading", { name: "Continuar", exact: true }) });
    const cards = panel
      .locator(".activity-card-base")
      .filter({ has: page.locator(".activity-identity") });
    assert.equal(await cards.count(), 3);
    await cards.nth(2).scrollIntoViewIfNeeded();
    await cards.nth(0).locator('.activity-cover[data-state="loaded"]').waitFor();
    await cards.nth(1).locator('.activity-cover[data-state="missing"]').waitFor();
    await cards.nth(2).locator('.activity-cover[data-state="error"]').waitFor();
    assert.equal(await panel.getByText("Privado no visible", { exact: true }).count(), 0);
    const geometry = async (stacked = width < 340) => {
      const result = await cards.evaluateAll(
        (items, stacked) =>
          items.map(card => {
            const cover = card.querySelector(".activity-cover").getBoundingClientRect();
            const copy = card.querySelector(".activity-identity-copy").getBoundingClientRect();
            const control = card.querySelector("select").getBoundingClientRect();
            const button = card.querySelector("button").getBoundingClientRect();
            const header = card.querySelector(".activity-identity").getBoundingClientRect();
            return {
              portrait: Math.abs(cover.height / cover.width - 1.5) < 0.06,
              lateral: cover.right <= copy.left + 1,
              priorityPlacement: stacked
                ? Math.abs(control.width - header.width) < 2 && control.top >= copy.bottom - 1
                : control.left >= cover.right - 1 &&
                  Math.abs(control.left - copy.left) < 2 &&
                  Math.abs(control.right - copy.right) < 2 &&
                  control.top >= copy.bottom - 1,
              fullWidthButton:
                Math.abs(button.width - header.width) < 2 && button.top >= header.bottom - 1,
              tapTargets: control.height >= 43 && button.height >= 43,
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
    await geometry();
    await cards.first().scrollIntoViewIfNeeded();
    await panel.screenshot({ path: "artifacts/v5/continue-cover/" + width + ".png" });
    // Prioridad y continuación mantienen sus controles y referencias existentes.
    await cards.first().getByRole("combobox").selectOption("high");
    await page.waitForFunction(() => {
      const select = document
        .querySelector(".activity-identity")
        ?.closest(".activity-card-base")
        ?.querySelector("select");
      return select?.value === "high" && !select.disabled;
    });
    assert.equal(await cards.first().getByRole("combobox").inputValue(), "high");
    await b("Continuar ejecución", cards.first()).click();
    await page.getByRole("dialog").waitFor();
    await page.getByRole("dialog").getByText("Ejecución de prueba 0", { exact: true }).waitFor();
    await b("Pausar", page.getByRole("dialog")).waitFor();
    await b("Cerrar", page.getByRole("dialog")).click();
    await page.getByRole("dialog").waitFor({ state: "hidden" });
    if (width === 384) {
      await b("Configuración").click();
      await page.getByLabel("Tamaño de texto").selectOption("2");
      await page.waitForFunction(() =>
        document.querySelector(".app")?.getAttribute("style")?.includes("--font-scale: 2")
      );
      await nav("Inicio").click();
      await geometry(true);
      await panel.screenshot({ path: "artifacts/v5/continue-cover/384-text-200.png" });
    }
    assert.deepEqual(errors, []);
    await ctx.close();
    console.log(
      "Continue cover proposal B:",
      width,
      "px; loaded, missing, failed, layout, actions OK"
    );
  }
} finally {
  await browser.close();
}
