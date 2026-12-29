/* global document, innerWidth */
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { chromium } from "playwright";

const url = process.env.BQ_V5_URL ?? "http://127.0.0.1:4175/";
const fixture = JSON.parse(
  await readFile("docs/transformation/contract/examples/02-gaming.json", "utf8")
);
const activity = fixture.activities[0];
const [old, active] = activity.executions;
// Synthetic scenario: a finished expansion, an active campaign replay and one untracked game completion.
old.scope = { kind: "part", partId: "part-extra" };
old.result.credit = "part";
old.snapshot.partTitle = "Expansión";
active.scope = { kind: "part", partId: "part-main" };
active.snapshot.partTitle = "Campaña";
for (const previous of active.previousContexts) previous.snapshot.partTitle = "Campaña";
for (const session of activity.sessions)
  if (session.executionId === active.id) session.snapshot.partTitle = "Campaña";
activity.historicalFacts.untrackedCompletions = 1;
const output = "artifacts/v5/past-run";
await mkdir(output, { recursive: true });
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
  for (const width of [320, 384, 768]) {
    const ctx = await browser.newContext({
      viewport: { width, height: 854 },
      acceptDownloads: true,
    });
    const page = await ctx.newPage();
    page.setDefaultTimeout(15000);
    page.on("dialog", d => void d.accept());
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    const d = () => page.getByRole("dialog");
    const b = (name, root = page) => root.getByRole("button", { name, exact: true });
    const l = name => d().getByLabel(name, { exact: true });
    const add = () => b("Agregar ejecución anterior", d());
    const detail = async () => {
      await b("Biblioteca", page.getByRole("navigation")).click();
      const card = page
        .locator("article.activity-card")
        .filter({ has: page.getByRole("heading", { name: activity.title, exact: true }) });
      await b("Ver detalle", card).click();
      await d().getByRole("heading", { name: activity.title, exact: true }).waitFor();
    };
    const part = name =>
      d()
        .locator(".detail-section .inset")
        .filter({ has: page.getByText(name, { exact: true }) });
    const capture = async name => {
      const geometry = await d().evaluate(el => ({
        overflow:
          el.scrollWidth > el.clientWidth + 1 ||
          document.documentElement.scrollWidth > innerWidth + 1,
        undersized: [
          ...el.querySelectorAll("button:not([disabled]),select:not([disabled])"),
        ].filter(n => n.getBoundingClientRect().height > 0 && n.getBoundingClientRect().height < 43)
          .length,
      }));
      assert.equal(geometry.overflow, false, `${width}px, ${name}`);
      assert.equal(geometry.undersized, 0);
      await page.screenshot({ path: `${output}/${width}-${name}.png`, animations: "disabled" });
    };
    await page.goto(url);
    await b("Configuración").click();
    await page.getByLabel("Importar respaldo v6").setInputFiles({
      name: "previous-run.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(fixture)),
    });
    await b("Importar 1 espacios", d()).click();
    await detail();
    await part("Campaña").getByText("main · 0 terminaciones", { exact: true }).waitFor();
    await part("Expansión").getByText("extra · 1 terminaciones", { exact: true }).waitFor();
    await d()
      .getByText(/1 terminación · 0/)
      .waitFor();
    assert.equal(await b("Ver ejecución", d()).count(), 2);
    await add().click();
    await d().getByRole("heading", { name: "Agregar ejecución anterior", exact: true }).waitFor();
    assert.equal(await l("Resultado").inputValue(), "finished");
    assert.equal(await l("Qué quieres hacer").count(), 0);
    await l("Ámbito").selectOption("part-main");
    assert.equal(await add().isDisabled(), true);
    assert.equal(await l("Fecha de inicio conocida").inputValue(), "");
    assert.equal(await l("Fecha de cierre conocida").inputValue(), "");
    await l("Terminación anterior").selectOption("activity");
    assert.equal(await l("Crédito de terminación").inputValue(), "activity");
    assert.equal(await l("Crédito de terminación").isDisabled(), true);
    await l("Nombre de ejecución (opcional)").fill("Primera vuelta");
    await capture("form");
    await add().click();
    await d().getByRole("heading", { name: activity.title, exact: true }).waitFor();
    await part("Campaña").getByText("main · 1 terminaciones", { exact: true }).waitFor();
    await d()
      .getByText(/1 terminación · 0/)
      .waitFor();
    assert.equal(await b("Ver ejecución", d()).count(), 3);
    await capture("three-runs");
    // No aggregate count remains; a separate old DLC run can be added without consuming anything.
    await add().click();
    await l("Ámbito").selectOption("part-extra");
    assert.equal(await l("Terminación anterior").count(), 0);
    assert.equal(await l("Resultado").inputValue(), "finished");
    assert.equal(await l("Crédito de terminación").inputValue(), "part");
    await l("Nombre de ejecución (opcional)").fill("Expansión adicional");
    await l("Fecha de cierre conocida").fill("2026-12-14");
    await add().click();
    await part("Expansión").getByText("extra · 2 terminaciones", { exact: true }).waitFor();
    assert.equal(await b("Ver ejecución", d()).count(), 4);
    await b("Cerrar", d()).click();
    await b("Configuración").click();
    const dl = page.waitForEvent("download");
    await b("Exportar espacio").click();
    const exported = JSON.parse(await readFile(await (await dl).path(), "utf8"));
    const updated = exported.activities.find(a => a.id === activity.id);
    assert.deepEqual(updated.executions.slice(0, 2), activity.executions);
    assert.deepEqual(updated.sessions, activity.sessions);
    assert.deepEqual(updated.historicalFacts, { lastUseOn: activity.historicalFacts.lastUseOn });
    const [campaign, expansion] = updated.executions.slice(2);
    assert.deepEqual(campaign.scope, { kind: "part", partId: "part-main" });
    assert.deepEqual(campaign.result, { outcome: "finished", credit: "activity" });
    assert.deepEqual(campaign.context, {});
    assert.equal(campaign.startedOn, undefined);
    assert.equal(campaign.closedOn, undefined);
    assert.equal(expansion.result.credit, "part");
    assert.equal(expansion.closedOn, "2026-12-14");
    assert.deepEqual(exported.planning, fixture.planning);
    assert.deepEqual(errors, []);
    await ctx.close();
    console.log(
      `Past run at ${width}px: historical reconciliation, new credit, context/dates and intact active execution verified`
    );
  }
} finally {
  await browser.close();
}
