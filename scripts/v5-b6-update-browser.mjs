import assert from "node:assert/strict";
import { createServer } from "node:http";
import { execFileSync } from "node:child_process";
import { readFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { extname, join, resolve, sep } from "node:path";
import { chromium } from "playwright";

const temp = await mkdtemp(join(tmpdir(), "bq-update-"));
const variant = join(temp, "next");
const current = resolve("dist-v5");
const currentVersion = JSON.parse(await readFile(join(current, "version.json"), "utf8")).version;
const nextVersion = currentVersion + "-test-update";
let served = current;
const types = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
  ".png": "image/png",
};
const server = createServer(async (req, res) => {
  const p = new URL(req.url, "http://localhost").pathname;
  const file = resolve(served, "." + (p === "/" ? "/index.html" : p));
  if (!file.startsWith(served + sep)) {
    res.writeHead(404).end();
    return;
  }
  try {
    const data = await readFile(file);
    res
      .writeHead(200, {
        "Content-Type": types[extname(file)] ?? "application/octet-stream",
        "Cache-Control": "no-cache",
      })
      .end(data);
  } catch {
    res.writeHead(404).end();
  }
});
let browser;
try {
  execFileSync(
    process.execPath,
    [
      "node_modules/vite/bin/vite.js",
      "build",
      "--config",
      "vite.v5.config.ts",
      "--outDir",
      variant,
    ],
    { env: { ...process.env, VITE_BQ_VERSION: nextVersion }, stdio: "pipe" }
  );
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const url = "http://127.0.0.1:" + server.address().port + "/";
  browser = await chromium.launch({
    headless: true,
    ...(process.env.BQ_CHROMIUM
      ? {
          executablePath: process.env.BQ_CHROMIUM,
          args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"],
        }
      : {}),
  });
  const ctx = await browser.newContext({
    viewport: { width: 384, height: 854 },
    acceptDownloads: true,
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("dialog", d => void d.accept());
  const b = (name, root = page) => root.getByRole("button", { name, exact: true });
  const nav = (name, root = page) => b(name, root.getByRole("navigation"));
  const d = (root = page) => root.getByRole("dialog");
  await page.goto(url);
  await page.getByText(currentVersion, { exact: true }).waitFor();
  await b("+ Espacio").click();
  await d().getByLabel("Nombre", { exact: true }).fill("Actualización sintética");
  await d().getByLabel("Perfil").selectOption("gaming");
  await b("Crear espacio", d()).click();
  await b("+ Juego").click();
  await d().getByLabel("Título").fill("Juego conservado");
  await b("Guardar", d()).click();
  await page.getByRole("heading", { name: "Juego conservado" }).waitFor();
  await b("Configuración").click();
  const exportDoc = async () => {
    const promise = page.waitForEvent("download");
    await b("Exportar espacio").click();
    const file = await promise;
    return JSON.parse(await readFile(await file.path(), "utf8"));
  };
  const before = await exportDoc();
  await page.waitForFunction(
    async () => !!(await navigator.serviceWorker.getRegistration())?.active,
    {},
    { timeout: 25000 }
  );
  await page.reload();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await b("Configuración").click();
  // The second window has an uncommitted draft. An update from the first must
  // not terminate it or invalidate its lazily loaded modules.
  const other = await ctx.newPage();
  await other.goto(url);
  await nav("Biblioteca", other).click();
  await b("+ Juego", other).click();
  await d(other).getByLabel("Título").fill("Borrador no guardado");
  served = variant;
  await b("Buscar actualización").click();
  await page.getByText(/Hay una actualización lista/).waitFor();
  assert.equal(await page.getByText(currentVersion, { exact: true }).count(), 1);
  await b("Aplicar actualización").click();
  await page.getByText(/Cierra otras pestañas de Backlog Quest/).waitFor();
  assert.equal(await d(other).getByLabel("Título").inputValue(), "Borrador no guardado");
  assert.equal(await other.getByText(currentVersion, { exact: true }).count(), 1);
  await other.close();
  await b("Aplicar actualización").click();
  await page.getByText(nextVersion, { exact: true }).waitFor({ timeout: 30000 });
  await b("Configuración").click();
  assert.deepEqual(await exportDoc(), before);
  await ctx.setOffline(true);
  await page.reload();
  await page.getByText(nextVersion, { exact: true }).waitFor();
  await nav("Biblioteca").click();
  await page.getByRole("heading", { name: "Juego conservado" }).waitFor();
  await nav("Lista").click();
  await page.getByRole("heading", { name: "Lista", exact: true }).waitFor();
  await nav("Plan").click();
  await page.getByRole("heading", { name: "Plan", exact: true }).waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "B6.04 PWA two real builds: waiting, second draft protected, manual apply, exact JSON and offline lazy routes OK"
  );
  await ctx.close();
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
  await rm(temp, { recursive: true, force: true });
}
