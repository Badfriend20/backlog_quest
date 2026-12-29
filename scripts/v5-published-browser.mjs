/* global location */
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
  let page = await ctx.newPage();
  const errors = [];
  const collectErrors = p => p.on("pageerror", e => errors.push(e.message));
  collectErrors(page);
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
  // An activated worker need not control its installing document yet. Try ordinary
  // reload/navigation in the SAME context, never force activation or bypass the SW.
  // Limit each attempt and report the browser state if control is not acquired.
  const navigationUrl = page.url();
  let controlled = false;
  for (const attempt of ["reload", "new-client", "new-client-reload"]) {
    if (attempt === "new-client") {
      await page.close();
      page = await ctx.newPage();
      collectErrors(page);
    }
    const response =
      attempt === "new-client" ? await page.goto(navigationUrl) : await page.reload();
    try {
      await page.waitForFunction(
        () => navigator.serviceWorker.controller?.state === "activated",
        {},
        { timeout: 5000 }
      );
      controlled = true;
      break;
    } catch {
      const diagnostic = await page.evaluate(async () => {
        const registration = await navigator.serviceWorker.getRegistration();
        return {
          url: location.href,
          scope: registration?.scope,
          active: registration?.active?.state,
          script: registration?.active?.scriptURL,
          controller: navigator.serviceWorker.controller?.state ?? null,
        };
      });
      console.error("SW navigation diagnostic:", {
        attempt,
        ...diagnostic,
        status: response?.status(),
        fromSW: response?.fromServiceWorker(),
      });
    }
  }
  assert.ok(controlled, "No activated service worker controlled the page after normal navigations");
  await page.getByText(packageVersion, { exact: true }).waitFor();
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
