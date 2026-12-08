import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { chromium } from "playwright";
const browser = await chromium.launch();
const base = "http://127.0.0.1:4173/";
const key = "backlog-quest:data:v2";
const path = "dist/sw.js";
const original = await fs.readFile(path, "utf8");
const data = JSON.parse(
  await fs.readFile("public/examples/backlog-quest-ejemplo-generico.json", "utf8")
);
data.preferences.activeView = "library";
try {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await ctx.newPage();
  await page.addInitScript(
    ({ data, key }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(data));
    },
    { data, key }
  );
  await page.goto(base);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  const manifest = await page.evaluate(async () => {
    const link = globalThis.document.querySelector('link[rel="manifest"]');
    return (await fetch(link.href)).json();
  });
  assert.equal(manifest.display, "standalone");
  assert.ok(manifest.icons.some(x => x.sizes === "192x192"));
  assert.ok(manifest.icons.some(x => x.sizes === "512x512"));
  await page.getByRole("button", { name: "+ Actividad", exact: true }).click();
  const editor = page.getByRole("dialog");
  await editor.getByLabel("Nombre", { exact: true }).fill("Borrador PWA");
  await fs.writeFile(path, original + "\n// Phase 7 worker update test\n");
  await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.getRegistration();
    await registration.update();
  });
  const update = page.getByRole("button", { name: "Actualizar", exact: true });
  await page
    .locator("output")
    .filter({ hasText: "Hay una actualización disponible." })
    .waitFor({ timeout: 30000 });
  assert.equal(await editor.getByLabel("Nombre", { exact: true }).inputValue(), "Borrador PWA");
  const before = await page.evaluate(() => localStorage.getItem("backlog-quest:data:v2"));
  page.once("dialog", d => d.dismiss());
  await page.keyboard.press("Escape");
  await editor.waitFor();
  page.once("dialog", d => d.accept());
  await page.keyboard.press("Escape");
  await editor.waitFor({ state: "hidden" });
  await update.click();
  await page.waitForLoadState("domcontentloaded");
  await page.locator("main h1").waitFor();
  await update.waitFor({ state: "hidden", timeout: 30000 });
  assert.equal(await page.evaluate(() => localStorage.getItem("backlog-quest:data:v2")), before);
  await ctx.setOffline(true);
  await page.reload();
  await page.locator("main h1").waitFor();
  await ctx.close();
  const broken = await browser.newContext();
  const recovery = await broken.newPage();
  const raw = "{respaldo inválido";
  await recovery.addInitScript(
    ({ key, raw }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, raw);
    },
    { key, raw }
  );
  await recovery.goto(base);
  await recovery.locator(".storage-alert").waitFor();
  assert.equal(await recovery.evaluate(key => localStorage.getItem(key), key), raw);
  await broken.close();
  console.log(
    "PHASE7_PWA: manifest, worker update, draft guard, offline persistence, corrupt-storage protection passed"
  );
} finally {
  await fs.writeFile(path, original);
  await browser.close();
}
