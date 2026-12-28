/* global document */
/* Optional visual gate: needs installed Playwright and Chromium; no network or deployment. */
import assert from "node:assert/strict";
import { mkdir, mkdtemp } from "node:fs/promises";
import { URL } from "node:url";
import { tmpdir } from "node:os";
import { join } from "node:path";
import process from "node:process";
import { test } from "node:test";

test("real browser responsive prototype", async t => {
  const { chromium } = await import("playwright");
  const output =
    process.env.BQ_SCREENSHOTS || (await mkdtemp(join(tmpdir(), "backlog-quest-b2-visual-")));
  t.diagnostic("Capturas: " + output);
  await mkdir(output, { recursive: true });
  const source = new URL("index.html", import.meta.url).href;
  const browser = await chromium.launch({
    headless: true,
    ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
  });
  try {
    for (const [width, height] of [
      [360, 800],
      [384, 854],
      [412, 915],
      [768, 1024],
      [1280, 900],
    ]) {
      const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
      const errors = [];
      page.on("pageerror", err => errors.push(err.message));
      await page.goto(source);
      async function verify(name) {
        await page.evaluate(() => document.fonts.ready);
        const metrics = await page.evaluate(() => {
          const buttons = [...document.querySelectorAll("button")].filter(b => {
            const rect = b.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0 && b.getClientRects().length > 0;
          });
          return {
            width: document.documentElement.scrollWidth,
            undersized: buttons
              .filter(b => b.getBoundingClientRect().height < 43.5)
              .map(b => b.textContent),
            nested: document.querySelectorAll("button button").length,
          };
        });
        assert.ok(metrics.width <= width + 1, width + " " + name + " overflow");
        assert.deepEqual(metrics.undersized, [], width + " " + name + " targets");
        assert.equal(metrics.nested, 0);
        await page.screenshot({ path: output + "/" + width + "-" + name + ".png", fullPage: true });
      }
      await verify("library");
      await page.getByRole("button", { name: "Abrir Nebulosa", exact: true }).click();
      await verify("detail");
      await page.locator('[data-act="run-detail"][data-id="x1"]').first().click();
      await page.locator('#dialog [data-act="context"]').click();
      await page.locator("[name=access]").selectOption("ac2");
      await page.locator("[name=env]").selectOption("Bazzite");
      await page.locator('#dialog [data-act="save"]').click();
      await page.locator("#dialogError").waitFor();
      await verify("context-error");
      page.on("dialog", dialog => dialog.accept());
      await page.keyboard.press("Escape");
      await page.locator('nav:visible [data-act="nav-queue"]').click();
      await page.locator('[data-act="review"]').click();
      await verify("review");
      await page.locator('nav:visible [data-act="nav-more"]').click();
      await page.locator('[data-act="nav-resources"]').click();
      await page.locator('[data-act="resource-impact"][data-id="r-old"]').click();
      await verify("impact");
      await page.keyboard.press("Escape");
      await page.locator('nav:visible [data-act="nav-more"]').click();
      await page.locator('[data-act="theme"]').click();
      await page.locator("[name=theme][value=light]").check();
      await page.locator("[name=large]").check();
      await page.locator('#dialog [data-act="save"]').click();
      await page.locator('nav:visible [data-act="nav-library"]').click();
      await verify("light-large");
      assert.deepEqual(errors, []);
      await page.close();
    }
  } finally {
    await browser.close();
  }
});
