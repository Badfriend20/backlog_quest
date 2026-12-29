import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, resolve, sep } from "node:path";
import { chromium } from "playwright";

// Rehearsal only. Same localhost origin/scope for both compiled applications.
// The context is isolated, every document is synthetic, nothing is deployed.
const legacy = resolve("dist");
const next = resolve("dist-v5");
const releaseVersion = JSON.parse(await readFile(join(next, "version.json"), "utf8")).version;
let served = legacy;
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
  if (!file.startsWith(served + sep)) return res.writeHead(404).end();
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
const old = await readFile("public/examples/backlog-quest-ejemplo-videojuegos.json", "utf8");
const converted = JSON.parse(
  await readFile("docs/transformation/contract/examples/02-gaming.json", "utf8")
);
let browser;
try {
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const url = "http://127.0.0.1:" + server.address().port + "/";
  browser = await chromium.launch({
    headless: true,
    ...(process.env.BQ_CHROMIUM
      ? {
          executablePath: process.env.BQ_CHROMIUM,
          args: [
            "--no-sandbox",
            "--disable-dev-shm-usage",
            "--disable-gpu",
            "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1",
          ],
        }
      : {}),
  });
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    acceptDownloads: true,
    serviceWorkers: "block",
  });
  let page = await ctx.newPage();
  await page.addInitScript(raw => {
    if (!localStorage.getItem("backlog-quest:data:v5"))
      localStorage.setItem("backlog-quest:data:v5", raw);
  }, old);
  const legacySnapshot = () =>
    page.evaluate(() =>
      Object.entries(localStorage)
        .filter(([key]) => key.startsWith("backlog-quest:"))
        .sort(([a], [b]) => a.localeCompare(b))
    );
  const legacyVersion = () =>
    page
      .getByText(/v4\.0\.6/)
      .first()
      .waitFor();
  const nextVersion = () => page.getByText(releaseVersion, { exact: true }).waitFor();
  const b = (name, root = page) => root.getByRole("button", { name, exact: true });
  const exportDoc = async () => {
    await b("Configuración").click();
    const dl = page.waitForEvent("download");
    await b("Exportar espacio").click();
    return JSON.parse(await readFile(await (await dl).path(), "utf8"));
  };
  // Storage/asset cutover rehearsal only: disable service workers so the
  // HTTP swap is deterministic; installed service-worker transition is
  // a separate gate and must not be inferred from this result.
  const switchTo = async (root, version) => {
    served = root;
    await page.close();
    page = await ctx.newPage();
    await page.goto(url);
    await version();
  };
  await page.goto(url);
  await legacyVersion();
  const beforeLegacy = await legacySnapshot();
  assert.ok(beforeLegacy.some(([key]) => key === "backlog-quest:data:v5"));
  await switchTo(next, nextVersion);
  assert.deepEqual(await legacySnapshot(), beforeLegacy, "v5 wrote legacy storage");
  await b("Configuración").click();
  await page.getByLabel("Importar respaldo v6", { exact: true }).setInputFiles({
    name: "synthetic.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(converted)),
  });
  await b("Importar 1 espacios", page.getByRole("dialog")).click();
  await page.getByRole("heading", { name: "Biblioteca", level: 1, exact: true }).waitFor();
  assert.deepEqual(await exportDoc(), converted);
  assert.deepEqual(await legacySnapshot(), beforeLegacy);
  // Roll back the served artifact without deleting storage or clearing site data.
  await switchTo(legacy, legacyVersion);
  assert.deepEqual(await legacySnapshot(), beforeLegacy, "rollback changed legacy storage");
  await switchTo(next, nextVersion);
  assert.deepEqual(await exportDoc(), converted, "v6 workspace lost on rollback/re-entry");
  assert.deepEqual(await legacySnapshot(), beforeLegacy);
  console.log(
    "B6.05 local rehearsal v4→v5→v4→v5: two real builds, both stores preserved (SW blocked; installed transition separate)."
  );
  await ctx.close();
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
