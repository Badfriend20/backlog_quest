/* global document, innerWidth */
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { chromium } from "playwright";
const url = process.env.BQ_V5_URL ?? "http://127.0.0.1:4175/";
const output = "artifacts/v5/b6";
await mkdir(output, { recursive: true });
const fixture = {
  format: "backlog-quest-space",
  schemaVersion: 6,
  space: { id: "b6-synthetic", name: "Espacio sintético B6" },
  settings: { profile: "gaming", capabilities: ["planning", "agenda"] },
  catalogs: { resources: [], environments: [], platforms: [], accessMethods: [], slots: [] },
  activities: ["Alfa", "Beta", "Gamma", "Delta"].map((title, i) => ({
    id: "a" + i,
    title,
    availability: "unrestricted",
    priority: "normal",
    parts: [],
    accesses: [],
    executions: [],
    sessions: [],
  })),
  planning: {
    queue: ["a0", "a1", "a2", "a3"].map((activityId, i) => ({
      activityId,
      intent: "next",
      ...(i === 2 ? { pinned: true } : {}),
    })),
  },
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
      hasTouch: width === 384,
      acceptDownloads: true,
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    const btn = (name, root = page) => root.getByRole("button", { name, exact: true });
    const nav = name => btn(name, page.getByRole("navigation"));
    const dialog = () => page.getByRole("dialog");
    const row = id => page.locator(`[data-queue-move-id="${id}"]`);
    const waitOrder = async titles => {
      await page.waitForFunction(
        expected =>
          [...document.querySelectorAll("article.queue-card > .result-row > strong")]
            .map(x => x.textContent.trim())
            .join("|") === expected.join("|"),
        titles.map((t, i) => i + 1 + ". " + t)
      );
    };
    await page.goto(url);
    await btn("Configuración").click();
    await page.getByLabel("Importar respaldo v6").setInputFiles({
      name: "synthetic-b6.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(fixture)),
    });
    await btn("Importar 1 espacios", dialog()).click();
    await nav("Inicio").click();
    await page.keyboard.press("Control+k");
    await page.getByLabel("Buscar", { exact: true }).waitFor();
    assert.equal(
      await page
        .getByLabel("Buscar", { exact: true })
        .evaluate(el => document.activeElement === el),
      true
    );
    await page.getByLabel("Buscar", { exact: true }).fill("Beta");
    await page.getByText("1 resultados", { exact: true }).waitFor();
    await page.keyboard.press("Alt+n");
    await dialog().waitFor();
    await page.keyboard.press("Escape");
    await dialog().waitFor({ state: "hidden" });
    await nav("Lista").click();
    await waitOrder(["Alfa", "Beta", "Gamma", "Delta"]);
    await btn("Arrastrar Alfa").focus();
    await page.keyboard.press("ArrowDown");
    await waitOrder(["Beta", "Alfa", "Gamma", "Delta"]);
    await row("a0").getByText("Organizar", { exact: true }).click();
    await btn("Final Alfa").click();
    await waitOrder(["Beta", "Delta", "Gamma", "Alfa"]);
    // Drag adjacent visible cards by actual mouse/touch pointer, not DOM mutation.
    await row("a0").evaluate(el => el.querySelector("summary")?.click());
    await row("a1").evaluate(el => el.scrollIntoView({ block: "center" }));
    const from = await btn("Arrastrar Beta").boundingBox();
    const to = await row("a3").boundingBox();
    assert.ok(from && to);
    const x = from.x + from.width / 2,
      y = from.y + from.height / 2;
    const tx = to.x + to.width / 2,
      ty = to.y + 30;
    assert.ok(ty < 790 && y > 65, "drag endpoints visible");
    if (width === 384) {
      const cdp = await ctx.newCDPSession(page);
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: tx, y: ty }],
      });
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    } else {
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(tx, ty, { steps: 8 });
      await page.mouse.up();
    }
    await waitOrder(["Delta", "Beta", "Gamma", "Alfa"]);
    await btn("Configuración").click();
    await page.getByLabel("Buscar en configuración").fill("rotacion");
    await page.getByRole("button", { name: "Planificación", exact: true }).click();
    assert.equal(
      await page.locator("#settings-planning").evaluate(el => document.activeElement === el),
      true
    );
    await page.getByLabel("Inicio de semana", { exact: true }).selectOption("7");
    await page.getByText("Cambios guardados.", { exact: true }).waitFor();
    await page.getByLabel("Posición al aplazar").selectOption("5");
    await page.getByText("Cambios guardados.", { exact: true }).waitFor();
    await page.getByLabel("Tamaño de texto").selectOption("2");
    await page.waitForFunction(() =>
      document.querySelector(".app")?.getAttribute("style")?.includes("--font-scale: 2")
    );
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
      false
    );
    await page.getByLabel("Tamaño de texto").selectOption("1");
    await page.waitForFunction(() =>
      document.querySelector(".app")?.getAttribute("style")?.includes("--font-scale: 1")
    );
    await btn("Vaciar espacio").click();
    assert.equal(await btn("Confirmar vaciado", dialog()).isDisabled(), true);
    const backup = page.waitForEvent("download");
    await btn("Descargar respaldo del espacio", dialog()).click();
    const file = await backup;
    const data = JSON.parse(await readFile(await file.path(), "utf8"));
    assert.equal(data.activities.length, 4);
    assert.equal(data.settings.planning.weekStartsOn, 7);
    await dialog().getByLabel("Confirmo que guardé el respaldo").check();
    await dialog().getByLabel("Escribe el nombre exacto del espacio").fill("Espacio sintético B6");
    await btn("Confirmar vaciado", dialog()).click();
    await page.getByText("Espacio vaciado.", { exact: true }).waitFor();
    await page.reload();
    await nav("Biblioteca").click();
    await page.getByText("0 resultados", { exact: true }).waitFor();
    assert.deepEqual(errors, []);
    await page.screenshot({ path: `${output}/${width}-after-reload.png` });
    await ctx.close();
    console.log(`B6.01 browser ${width}: OK`);
  } finally {
    await browser.close();
  }
}
