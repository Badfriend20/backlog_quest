import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { chromium } from "playwright";
const require = createRequire(import.meta.url);
const url = process.env.BQ_V5_URL ?? "http://127.0.0.1:4175/";
const output = "artifacts/v5/b4";
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ headless: true });
const fixture = JSON.parse(
  await readFile(
    new URL("../docs/transformation/contract/examples/07-merge-before.json", import.meta.url),
    "utf8"
  )
);
const example = fixture.activities[0];
fixture.activities = Array.from({ length: 85 }, (_, i) => ({
  ...structuredClone(example),
  id: "activity-" + i,
  title: "Juego de prueba " + i,
  accesses: example.accesses.map(a => ({ ...a, id: i === 0 ? a.id : "license-" + i })),
  executions: i === 0 ? structuredClone(example.executions) : [],
}));
fixture.planning.queue = fixture.activities.map(a => ({
  activityId: a.id,
  intent: "next",
  assignment: {
    mode: "fixed",
    context: { accessId: a.accesses[0].id, resourceId: "r-a-baz", environmentId: "env-baz" },
  },
}));
try {
  for (const [width, height] of [
    [384, 854],
    [1280, 900],
  ]) {
    const ctx = await browser.newContext({ viewport: { width, height }, acceptDownloads: true });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    page.on("dialog", d => d.accept());
    const button = (name, root = page) => root.getByRole("button", { name, exact: true });
    const dialog = () => page.getByRole("dialog");
    async function capture(name) {
      const geometry = await page.evaluate(() => {
        const container = document.querySelector("dialog[open]") ?? document.documentElement;
        const controls = [
          ...container.querySelectorAll(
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
      await page.screenshot({ path: output + "/" + width + "-" + name + ".png", fullPage: true });
      assert.equal(geometry.overflow, false, name + " overflow");
      assert.deepEqual(geometry.small, [], name + " touch targets");
      await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
      const violations = await page.evaluate(async () =>
        (
          await window.axe.run({
            runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] },
          })
        ).violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) }))
      );
      assert.deepEqual(violations, [], name + " axe");
    }
    await page.goto(url);
    await button("+ Espacio").click();
    await dialog().getByLabel("Nombre", { exact: true }).fill("Prueba B4");
    await dialog().getByLabel("Perfil").selectOption("gaming");
    await button("Crear espacio", dialog()).click();
    await button("+ Juego").click();
    await dialog().getByLabel("Título").fill("Juego nuevo");
    await button("Guardar", dialog()).click();
    await button("Ver detalle").click();
    await capture("detail-empty");
    // Contextual draft can be cancelled without any persisted catalog entry.
    await button("+ Acceso", dialog()).click();
    await dialog().getByText("+ Nueva plataforma en este borrador", { exact: true }).click();
    await dialog().getByLabel("Nombre de la plataforma").fill("No persistir");
    await button("Agregar plataforma", dialog()).click();
    await button("← Volver al detalle", dialog()).click();
    await button("+ Acceso", dialog()).click();
    await dialog().getByLabel("Nombre del acceso (opcional)").fill("Steam licencia");
    await dialog().getByText("+ Nueva plataforma en este borrador", { exact: true }).click();
    await dialog().getByLabel("Nombre de la plataforma").fill("Steam ficticio");
    await button("Agregar plataforma", dialog()).click();
    await dialog().getByLabel("Disponibilidad del acceso").selectOption("available");
    await dialog().getByText("Compatibilidad y excepciones", { exact: true }).click();
    await dialog().getByText("Crear recurso o entorno en el borrador", { exact: true }).click();
    await dialog().getByLabel("Nombre del nuevo entorno").fill("Bazzite");
    await button("Agregar entorno", dialog()).click();
    await dialog().getByLabel("Nombre del nuevo recurso físico").fill("Equipo A");
    await button("Agregar recurso", dialog()).click();
    await dialog().getByLabel("Compatibilidad por defecto").selectOption("allow");
    await capture("contextual-access");
    await button("Guardar acceso", dialog()).click();
    await button("+ Ejecución", dialog()).click();
    await dialog().getByLabel("Acceso", { exact: true }).selectOption({ label: "Steam licencia" });
    await dialog()
      .getByLabel("Recurso físico", { exact: true })
      .selectOption({ label: "Equipo A" });
    await dialog().getByLabel("Entorno", { exact: true }).selectOption({ label: "Bazzite" });
    await capture("start-context");
    await button("Iniciar", dialog()).click();
    await button("Ver ejecución", dialog()).click();
    await button("Pausar", dialog()).click();
    await button("Continuar", dialog()).click();
    await button("Cerrar ejecución", dialog()).click();
    await button("Guardar resultado", dialog()).click();
    await button("← Volver al detalle", dialog()).click();
    await button("Cerrar", dialog()).click();
    await button("Configuración").click();
    const download = page.waitForEvent("download");
    await button("Exportar espacio").click();
    const created = JSON.parse(await readFile(await (await download).path(), "utf8"));
    assert.equal(created.catalogs.platforms.length, 1);
    assert.equal(created.catalogs.platforms[0].name, "Steam ficticio");
    assert.equal(
      created.catalogs.resources[0].environmentIds[0],
      created.catalogs.environments[0].id
    );
    assert.equal(created.activities[0].executions.length, 1);
    assert.equal(created.activities[0].executions[0].state, "closed");
    await page
      .getByLabel("Importar respaldo v6")
      .setInputFiles({
        name: "synthetic.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(fixture)),
      });
    await button("Importar 1 espacios", dialog()).click();
    await page.getByRole("heading", { name: "Biblioteca", exact: true }).waitFor();
    await page.getByLabel("Espacio activo").selectOption({ label: fixture.space.name });
    await button("Configuración").click();
    await button("Administrar catálogos").click();
    const source = page
      .locator("article")
      .filter({ has: page.getByText("Equipo A Bazzite", { exact: true }) });
    await button("Administrar relaciones", source).click();
    await dialog().getByLabel("Destino").selectOption("r-a-win");
    await dialog().getByLabel("Confirmo que representan la misma entidad real").check();
    await button("Revisar impacto", dialog()).click();
    await dialog().getByRole("heading", { name: "87 referencias" }).waitFor();
    await capture("merge-preview");
    await button("Confirmar operación", dialog()).click();
    await source.waitFor({ state: "detached" });
    await capture("merged-catalog");
    await button("Volver").click();
    const exportMerged = page.waitForEvent("download");
    await button("Exportar espacio").click();
    const merged = JSON.parse(await readFile(await (await exportMerged).path(), "utf8"));
    assert.equal(merged.planning.queue.length, 85);
    assert(merged.planning.queue.every(q => q.assignment.context.resourceId === "r-a-win"));
    assert.equal(merged.activities[0].executions[0].snapshot.resourceName, "Equipo A Bazzite");
    assert.deepEqual(merged.activities[0].executions[0].result, example.executions[0].result);
    assert(!merged.catalogs.resources.some(r => r.id === "r-a-baz"));
    assert.deepEqual(errors, []);
    console.log(
      "B4 browser:",
      width,
      "contextual create, canonical execution, 85 future references and historical snapshot verified"
    );
    await ctx.close();
  }
} finally {
  await browser.close();
}
