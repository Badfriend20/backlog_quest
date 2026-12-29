import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";

const url = process.env.BQ_V5_URL ?? "http://127.0.0.1:4175/";
const packageVersion = JSON.parse(await readFile("package.json", "utf8")).version;
const fixture = JSON.parse(
  await readFile("docs/transformation/contract/examples/02-gaming.json", "utf8")
);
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
  const ctx = await browser.newContext({
    viewport: { width: 384, height: 854 },
    acceptDownloads: true,
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  const b = (name, root = page) => root.getByRole("button", { name, exact: true });
  await page.goto(url);
  await page.getByText(packageVersion, { exact: true }).waitFor();
  await b("Configuración").click();
  await page.getByLabel("Importar respaldo v6").setInputFiles({
    name: "synthetic-release.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(fixture)),
  });
  await b("Importar 1 espacios", page.getByRole("dialog")).click();
  await page.getByRole("heading", { name: "Biblioteca", exact: true, level: 1 }).waitFor();
  await page.waitForFunction(
    async () => (await navigator.serviceWorker.getRegistration())?.active?.state === "activated",
    {},
    { timeout: 30000 }
  );
  await page.reload();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await ctx.setOffline(true);
  await page.reload();
  await page.getByText(packageVersion, { exact: true }).waitFor();
  for (const name of ["Inicio", "Lista", "Plan", "Biblioteca"]) {
    await b(name, page.getByRole("navigation")).click();
    await page.getByRole("heading", { name, exact: true, level: 1 }).waitFor();
  }
  await b("Configuración").click();
  const pending = page.waitForEvent("download");
  await b("Exportar espacio").click();
  const file = await pending;
  const data = JSON.parse(await readFile(await file.path(), "utf8"));
  assert.deepEqual(data, fixture);
  assert.deepEqual(errors, []);
  console.log(
    "Fresh Chromium: correct release, active SW, reload offline/lazy routes and exact synthetic JSON."
  );
  await ctx.close();
} finally {
  await browser.close();
}
