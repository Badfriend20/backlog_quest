/* global document, innerWidth */
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { chromium } from "playwright";

const url = process.env.BQ_V5_URL ?? "http://127.0.0.1:4175/";
const fixture = JSON.parse(
  await readFile("docs/transformation/contract/examples/02-gaming.json", "utf8")
);
const [active, paused, planned] = fixture.activities;
active.cover =
  "data:image/png;base64," + (await readFile("v5/public/icons/icon-192.png")).toString("base64");
active.title =
  "Nebulosa con un nombre actualizado extraordinariamente largo para comprobar el ajuste";
active.executions.find(r => r.state === "active").snapshot.activityTitle = active.title;
paused.executions.push({
  id: "x-paused",
  state: "paused",
  scope: { kind: "activity" },
  context: { accessId: "a-orbit-steam", resourceId: "r-b", environmentId: "env-baz" },
  previousContexts: [],
  startedOn: "2026-12-19",
  snapshot: { activityTitle: paused.title },
});
planned.cover = "https://example.invalid/qa-cover.png";
const secret = structuredClone(planned);
secret.id = "a-private-qa";
secret.title = "Plan privado sintético";
secret.private = true;
secret.accesses[0].id = "a-private-access";
secret.executions[0].id = "x-private";
secret.executions[0].context.accessId = "a-private-access";
secret.executions[0].agenda.recurrences[0].weekday = 7;
fixture.activities.push(secret);
fixture.settings.hidePrivateByDefault = true;
const output = "artifacts/v5/plan-cover";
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
    await ctx.route("https://example.invalid/**", route => route.abort());
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    const b = (name, root = page) => root.getByRole("button", { name, exact: true });
    const nav = name => b(name, page.getByRole("navigation"));
    const card = title =>
      page
        .locator("article.activity-card-base")
        .filter({ has: page.getByText(title, { exact: true }) });
    const cover = async (title, state) => {
      await card(title).scrollIntoViewIfNeeded();
      await card(title).locator(`.activity-cover[data-state="${state}"]`).waitFor();
    };
    const geometry = async () => {
      const result = await page.locator("article.activity-card-base").evaluateAll(cards =>
        cards.map(card => {
          const cover = card.querySelector(".activity-cover").getBoundingClientRect();
          const copy = card.querySelector(".activity-identity-copy").getBoundingClientRect();
          const button = card.querySelector(".activity-card-primary > button");
          const bounds = card.querySelector(".activity-identity").getBoundingClientRect();
          return {
            portrait: Math.abs(cover.height / cover.width - 1.5) < 0.06,
            lateral: cover.right <= copy.left + 1,
            noOverflow:
              card.scrollWidth <= card.clientWidth + 1 &&
              document.documentElement.scrollWidth <= innerWidth + 1,
            action:
              !button ||
              (button.getBoundingClientRect().height >= 43 &&
                Math.abs(button.getBoundingClientRect().width - bounds.width) < 2),
          };
        })
      );
      assert.ok(
        result.length && result.every(x => Object.values(x).every(Boolean)),
        `${width}px ${JSON.stringify(result)}`
      );
    };
    const capture = async name => {
      await page.screenshot({ path: `${output}/${width}-${name}.png`, animations: "disabled" });
      await geometry();
    };
    await page.goto(url);
    await b("Configuración").click();
    await page.getByLabel("Importar respaldo v6").setInputFiles({
      name: "synthetic-plan.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(fixture)),
    });
    await b("Importar 1 espacios", page.getByRole("dialog")).click();
    await nav("Plan").click();
    await b("En curso").click();
    await cover(active.title, "loaded");
    await cover(paused.title, "missing");
    await cover(planned.title, "error");
    assert.equal(await card(secret.title).count(), 0);
    await card(active.title).getByText("Steam · Portátil B · Bazzite", { exact: true }).waitFor();
    await capture("open");
    await card(active.title).getByRole("combobox").selectOption("high");
    await page.getByText("Prioridad actualizada.", { exact: true }).waitFor();
    await b("Abrir ejecución", card(active.title)).click();
    await page.getByRole("dialog").getByText("Segundo nivel", { exact: true }).waitFor();
    await b("Cerrar", page.getByRole("dialog")).click();
    await b("Historial").click();
    // Both historical snapshot and aggregated legacy credits retain the current cover.
    await cover("Nebulosa", "loaded");
    await cover(active.title, "loaded");
    await card("Nebulosa").getByText("Steam · Equipo ya retirado", { exact: true }).waitFor();
    assert.equal(await card(active.title).getByRole("combobox").count(), 0);
    await capture("history");
    await b("Agenda").click();
    await page.getByLabel("Desde", { exact: true }).fill("2026-12-28");
    await cover(active.title, "loaded");
    await cover(planned.title, "error");
    assert.equal(await card(secret.title).count(), 0);
    await card(active.title)
      .getByText(/30–60 min estimados/)
      .waitFor();
    await capture("agenda");
    await b(`Abrir ejecución: ${planned.title}`, card(planned.title)).click();
    await page.getByRole("dialog").waitFor();
    await b("Cerrar", page.getByRole("dialog")).click();
    if (width === 384) {
      await b("Configuración").click();
      await page.getByLabel("Tamaño de texto").selectOption("2");
      await nav("Plan").click();
      await b("En curso").click();
      await capture("open-text-200");
      await b("Historial").click();
      await capture("history-text-200");
      await b("Agenda").click();
      await capture("agenda-text-200");
    }
    await b("Configuración").click();
    const download = page.waitForEvent("download");
    await b("Exportar espacio").click();
    const result = JSON.parse(await readFile(await (await download).path(), "utf8"));
    const expected = structuredClone(fixture);
    expected.activities[0].priority = "high";
    // Commands may record a priority-change event; all activity records and agendas stay intact.
    assert.deepEqual(result.activities, expected.activities);
    assert.deepEqual(errors, []);
    await ctx.close();
    console.log(`Plan cover: ${width}px, open/history/agenda, privacy, actions and data OK`);
  }
} finally {
  await browser.close();
}
