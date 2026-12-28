import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { chromium } from "playwright";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const url = process.env.BQ_V5_URL ?? "http://127.0.0.1:4175/";
const output = "artifacts/v5";
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ headless: true });
try {
  for (const [width, height] of [
    [360, 800],
    [384, 854],
    [412, 915],
    [768, 1024],
    [1280, 900],
  ]) {
    const ctx = await browser.newContext({ viewport: { width, height }, acceptDownloads: true });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(url);
    await page.getByRole("button", { name: "+ Espacio", exact: true }).click();
    const form = page.getByRole("dialog");
    await form.getByLabel("Nombre", { exact: true }).fill("Prueba de navegador");
    await form.getByLabel("Perfil").selectOption("gaming");
    await form.getByRole("button", { name: "Crear espacio", exact: true }).click();
    await page.getByRole("heading", { name: "Biblioteca", exact: true }).waitFor();
    await page.getByRole("button", { name: "+ Juego", exact: true }).click();
    const long =
      "Una actividad de prueba con un título extraordinariamente largo para revisar la geometría del diseño";
    await page.getByRole("dialog").getByLabel("Título").fill(long);
    await page.getByRole("dialog").getByRole("button", { name: "Guardar", exact: true }).click();
    await page.getByRole("heading", { name: long }).waitFor();
    await page.reload();
    await page.getByRole("navigation").getByRole("button", { name: "Biblioteca" }).click();
    await page.getByRole("heading", { name: long }).waitFor();
    await page.getByLabel("Buscar", { exact: true }).fill("no existe");
    await page.getByRole("heading", { name: "Sin resultados" }).waitFor();
    await page.getByLabel("Buscar", { exact: true }).fill("");
    const checkGeometry = async name => {
      const result = await page.evaluate(() => {
        const controls = [
          ...document.querySelectorAll(
            "button:not([disabled]),select:not([disabled]),input:not([disabled]):not([type=checkbox])"
          ),
        ].filter(x => x.getClientRects().length);
        return {
          overflow: document.documentElement.scrollWidth > innerWidth,
          small: controls
            .filter(x => {
              const r = x.getBoundingClientRect();
              return r.width < 43 || r.height < 43;
            })
            .map(x => x.textContent || x.getAttribute("aria-label") || x.tagName),
        };
      });
      assert.equal(result.overflow, false, `${width} ${name}: horizontal overflow`);
      assert.deepEqual(result.small, [], `${width} ${name}: small target`);
      await page.screenshot({ path: `${output}/${width}-${name}.png`, fullPage: true });
    };
    await checkGeometry("grid");
    async function accessibility(name) {
      await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
      const violations = await page.evaluate(async () => {
        const result = await window.axe.run({
          runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] },
        });
        return result.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) }));
      });
      assert.deepEqual(violations, [], `${width} ${name}: axe violations`);
    }
    await accessibility("grid");
    await page.getByRole("button", { name: "Vista de lista", exact: true }).click();
    await checkGeometry("list");
    await page.getByRole("button", { name: "+ Juego", exact: true }).click();
    await checkGeometry("dialog");
    await page.keyboard.press("Escape");
    await page.getByRole("dialog").waitFor({ state: "hidden" });
    assert.equal(await page.evaluate(() => document.activeElement?.textContent?.trim()), "+ Juego");
    await page.getByRole("button", { name: "Configuración", exact: true }).click();
    await page.getByLabel("Tema", { exact: true }).selectOption("light");
    await page.getByText("Cambios guardados.", { exact: true }).waitFor();
    await checkGeometry("light");
    await accessibility("light");
    await page.getByLabel("Tamaño de texto").selectOption("2");
    await page.waitForFunction(() =>
      document.querySelector(".app")?.getAttribute("style")?.includes("--font-scale: 2")
    );
    await checkGeometry("scale-200");
    await page.getByLabel("Tamaño de texto").selectOption("1");
    await page.waitForFunction(() =>
      document.querySelector(".app")?.getAttribute("style")?.includes("--font-scale: 1")
    );
    if (width === 384) {
      const downloadPromise = page.waitForEvent("download");
      await page.getByRole("button", { name: "Exportar espacio", exact: true }).click();
      const download = await downloadPromise;
      const data = JSON.parse(await readFile(await download.path(), "utf8"));
      assert.equal(data.schemaVersion, 6);
      assert.equal(data.activities[0].title, long);
      await page.getByLabel("Importar respaldo v6").setInputFiles({
        name: "backup.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(data)),
      });
      await page.getByRole("dialog").getByRole("button", { name: "Importar 1 espacios" }).click();
      await page.getByRole("heading", { name: "Biblioteca", exact: true }).waitFor();
      // Real transaction CAS across two tabs; second tab has old revision.
      const other = await ctx.newPage();
      await other.goto(url);
      await other.getByRole("heading", { name: "Inicio", exact: true }).waitFor();
      await other.getByRole("navigation").getByRole("button", { name: "Biblioteca" }).click();
      await page.getByRole("button", { name: "+ Juego", exact: true }).click();
      await page.getByRole("dialog").getByLabel("Título").fill("Guardado en primera pestaña");
      await page.getByRole("dialog").getByRole("button", { name: "Guardar", exact: true }).click();
      await page.getByRole("heading", { name: "Guardado en primera pestaña" }).waitFor();
      await other.getByRole("button", { name: "+ Juego", exact: true }).click();
      await other.getByRole("dialog").getByLabel("Título").fill("No debe guardarse");
      await other.getByRole("dialog").getByRole("button", { name: "Guardar", exact: true }).click();
      await other.getByRole("alert").filter({ hasText: "Los datos cambiaron" }).waitFor();
      await other.close();
      // Simulated quota error in the actual IDB transaction: no partial workspace.
      await page.evaluate(() => {
        const original = IDBObjectStore.prototype.put;
        IDBObjectStore.prototype.put = function (...args) {
          if (this.name === "spaces")
            throw new DOMException("Simulated quota", "QuotaExceededError");
          return original.apply(this, args);
        };
      });
      await page.getByRole("button", { name: "+ Juego", exact: true }).click();
      await page.getByRole("dialog").getByLabel("Título").fill("No debe persistir");
      await page.getByRole("dialog").getByRole("button", { name: "Guardar", exact: true }).click();
      await page.getByRole("alert").filter({ hasText: "No hay espacio suficiente" }).waitFor();
      await page.reload();
      await page.getByRole("navigation").getByRole("button", { name: "Biblioteca" }).click();
      await page.getByRole("heading", { name: "Guardado en primera pestaña" }).waitFor();
      assert.equal(await page.getByRole("heading", { name: "No debe persistir" }).count(), 0);
      await page.evaluate(async () => {
        await navigator.serviceWorker.ready;
        if (!navigator.serviceWorker.controller)
          await new Promise(resolve =>
            navigator.serviceWorker.addEventListener("controllerchange", resolve, { once: true })
          );
      });
      await ctx.setOffline(true);
      await page.reload();
      await page.getByRole("heading", { name: "Inicio", exact: true }).waitFor();
      await page.getByRole("navigation").getByRole("button", { name: "Biblioteca" }).click();
      await page.getByRole("heading", { name: "Guardado en primera pestaña" }).waitFor();
      await ctx.setOffline(false);
      await page.getByRole("button", { name: "Configuración", exact: true }).click();
      await page.getByRole("button", { name: "Recuperar revisión anterior" }).click();
      await page
        .getByRole("dialog")
        .getByRole("button", { name: /Recuperar revisión/ })
        .click();
      await page.getByText("Se recuperó el respaldo anterior.", { exact: true }).waitFor();
      await page.getByRole("navigation").getByRole("button", { name: "Biblioteca" }).click();
      assert.equal(
        await page.getByRole("heading", { name: "Guardado en primera pestaña" }).count(),
        0
      );
      await page.getByRole("heading", { name: long }).waitFor();
    }
    assert.deepEqual(errors, [], `${width}: page errors`);
    await ctx.close();
    console.log("PASS", width, height);
  }
} finally {
  await browser.close();
}
