/* global document, innerWidth, window */
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { chromium } from "playwright";

const require = createRequire(import.meta.url);
const url = process.env.BQ_V5_URL ?? "http://127.0.0.1:4175/";
const output = "artifacts/v5/b6-integral";
await mkdir(output, { recursive: true });
const example = JSON.parse(
  await readFile("docs/transformation/contract/examples/02-gaming.json", "utf8")
);
const secret = "Privacidad sintética única";
const fixture = structuredClone(example);
fixture.space.name = "QA visual sintético";
fixture.settings.hidePrivateByDefault = true;
fixture.settings.capabilities.push("goals", "customFields");
fixture.activities[0].title =
  "Nebulosa: una campaña con título extraordinariamente extenso y expansión de prueba";
fixture.activities.push({
  id: "qa-private",
  title: secret,
  private: true,
  availability: "unrestricted",
  priority: "critical",
  parts: [],
  accesses: [],
  sessions: [],
  executions: [
    {
      id: "qa-private-closed",
      scope: { kind: "activity" },
      context: {},
      state: "closed",
      previousContexts: [],
      result: { outcome: "finished", credit: "activity" },
      snapshot: { activityTitle: secret },
      closedOn: "2026-01-01",
    },
    {
      id: "qa-private-plan",
      scope: { kind: "activity" },
      context: {},
      state: "planned",
      previousContexts: [],
    },
  ],
});
fixture.events.push({
  id: "qa-private-event",
  kind: "test",
  description: secret,
  activityId: "qa-private",
});
fixture.planning.queue.push({ activityId: "qa-private", intent: "next" });
fixture.activities[0].dependencyIds = [
  ...new Set([...(fixture.activities[0].dependencyIds ?? []), "qa-private"]),
];
const benchmarks = [];
const viewportThemes = [
  [360, 800, "light"],
  [384, 854, "midnight"],
  [412, 915, "graphite"],
  [768, 1024, "forest"],
  [1280, 900, "system"],
];
function largeFixture() {
  const d = structuredClone(example);
  d.space = { id: "qa-large", name: "1000 relaciones sintéticas" };
  d.settings = {
    profile: "gaming",
    capabilities: [
      "planning",
      "parts",
      "accesses",
      "resources",
      "environments",
      "sessions",
      "agenda",
    ],
  };
  d.activities = Array.from({ length: 1000 }, (_, i) => {
    const id = "large-" + i;
    const use = i % 4 === 0;
    return {
      id,
      title: "Relacional " + String(i).padStart(4, "0"),
      priority: i % 7 === 0 ? "high" : "normal",
      availability: "unrestricted",
      tags: ["Grupo " + (i % 8)],
      parts: [
        { id: id + "-part1", title: "Campaña" },
        { id: id + "-part2", title: "Extra" },
      ],
      accesses: [
        {
          id: id + "-steam",
          label: "Licencia A",
          availability: "available",
          platformId: "p-steam",
          methodId: "m-own",
        },
        {
          id: id + "-app",
          label: "Licencia B",
          availability: "available",
          platformId: "p-app",
          methodId: "m-sub",
        },
      ],
      executions: use
        ? [
            {
              id: id + "-run",
              state: "closed",
              scope: { kind: "part", partId: id + "-part1" },
              context: { accessId: id + "-steam", resourceId: "r-a", environmentId: "env-baz" },
              previousContexts: [],
              snapshot: {
                activityTitle: "Título pasado " + i,
                partTitle: "Campaña",
                platformName: "Steam",
                resourceName: "Portátil A",
                environmentName: "Bazzite",
              },
              result: { outcome: "finished", credit: "part" },
              closedOn: "2026-01-01",
            },
          ]
        : [],
      sessions: use
        ? [
            {
              id: id + "-session",
              executionId: id + "-run",
              context: { accessId: id + "-steam", resourceId: "r-a", environmentId: "env-baz" },
              snapshot: { activityTitle: "Título pasado " + i, resourceName: "Portátil A" },
              minutes: 30,
              on: "2026-01-01",
            },
          ]
        : [],
    };
  });
  d.planning = {
    queue: d.activities.map((a, i) => ({
      activityId: a.id,
      intent: "next",
      ...(i % 5 === 0
        ? {
            assignment: {
              mode: "fixed",
              context: { accessId: a.id + "-steam", resourceId: "r-b", environmentId: "env-win" },
            },
          }
        : {}),
    })),
  };
  d.events = [];
  return d;
}
for (const [width, height, theme] of viewportThemes) {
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
      viewport: { width, height },
      acceptDownloads: true,
      hasTouch: width < 500,
      colorScheme: theme === "system" ? "light" : "dark",
    });
    const page = await ctx.newPage();
    page.setDefaultTimeout(15000);
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    page.on("dialog", d => void d.accept());
    const b = (name, root = page) => root.getByRole("button", { name, exact: true });
    const nav = async name => {
      await b(name, page.getByRole("navigation")).click();
      await page.getByRole("heading", { name, exact: true, level: 1 }).waitFor();
    };
    const settings = async () => {
      await b("Configuración").click();
      await page.getByRole("heading", { name: "Configuración", exact: true, level: 1 }).waitFor();
    };
    const d = () => page.getByRole("dialog");
    const label = (name, root = page) => root.getByLabel(name, { exact: true });
    const importData = async data => {
      await settings();
      await label("Importar respaldo v6").setInputFiles({
        name: "synthetic.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(data)),
      });
      await b("Importar 1 espacios", d()).click();
      await page.getByRole("heading", { name: "Biblioteca", exact: true, level: 1 }).waitFor();
    };
    const geometry = async name => {
      const result = await page.evaluate(() => {
        const root = document.querySelector("dialog[open]") ?? document.querySelector("main");
        const controls = [
          ...root.querySelectorAll(
            "button:not([disabled]),select:not([disabled]),input:not([disabled]):not([type=checkbox]),label.check"
          ),
        ].filter(x => x.getClientRects().length);
        return {
          overflow:
            document.documentElement.scrollWidth > innerWidth ||
            (root.tagName === "DIALOG" && root.scrollWidth > root.clientWidth + 1),
          small: controls
            .filter(x => {
              const r = x.getBoundingClientRect();
              return r.width < 43 || r.height < 43;
            })
            .map(
              x => x.textContent.trim().slice(0, 48) || x.getAttribute("aria-label") || x.tagName
            ),
        };
      });
      assert.equal(result.overflow, false, width + " " + name + " overflow");
      assert.deepEqual(result.small, [], width + " " + name + " small targets");
    };
    const capture = async (name, axe = true) => {
      await geometry(name);
      if (axe) {
        if (!(await page.evaluate(() => !!window.axe)))
          await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
        const violations = await page.evaluate(async () =>
          (
            await window.axe.run({
              runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] },
            })
          ).violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) }))
        );
        assert.deepEqual(violations, [], width + " " + name + " axe");
      }
      await page.screenshot({ path: output + "/" + width + "-" + name + ".png", fullPage: false });
    };
    const hidden = async () =>
      assert.equal(
        await page.getByText(secret, { exact: false }).count(),
        0,
        "Private title leaked"
      );
    await page.goto(url);
    await importData(fixture);
    await settings();
    await label("Tema").selectOption(theme);
    await page.waitForFunction(
      t => document.querySelector(".app")?.getAttribute("data-theme") === t,
      theme
    );
    await capture("settings");
    // PWA precache must cover views never opened before losing connection.
    if (width === 384) {
      await page.waitForFunction(
        async () => !!(await navigator.serviceWorker.getRegistration())?.active,
        {},
        { timeout: 25000 }
      );
      await page.reload();
      await page.waitForFunction(() => !!navigator.serviceWorker.controller);
      await ctx.setOffline(true);
    }
    await nav("Inicio");
    await hidden();
    await capture("home");
    await nav("Lista");
    await hidden();
    await capture("manual");
    await b("Sugerida").click();
    await hidden();
    await capture("suggested");
    await b("Revisión").click();
    await capture("review", width === 384);
    await nav("Plan");
    await hidden();
    await capture("plan");
    await b("Historial").click();
    await hidden();
    await capture("history");
    await b("Agenda").click();
    await hidden();
    await capture("agenda");
    await nav("Biblioteca");
    await hidden();
    await capture("grid");
    await b("Vista de lista").click();
    await capture("list", width === 384);
    await b(
      "Ver detalle",
      page.locator("article.activity-card").filter({
        has: page.getByRole("heading", { name: fixture.activities[0].title, exact: true }),
      })
    ).click();
    await d().waitFor();
    await capture("detail");
    await b("Editar juego", d()).click();
    await capture("edit", width === 384);
    if (width === 384) {
      await page.getByText(/^Dependencias \(/).click();
      await hidden();
      await d().getByText("Dependencia privada vinculada", { exact: true }).waitFor();
    }
    await page.keyboard.press("Escape");
    await b("Cerrar", d()).click();
    await d().waitFor({ state: "hidden" });
    await settings();
    await b("Administrar catálogos").click();
    await page.getByRole("heading", { name: "Catálogos", exact: true }).waitFor();
    await capture("catalogs");
    if (width === 384) {
      await ctx.setOffline(false);
      await settings();
      await label("Tema").selectOption("custom");
      await page.waitForFunction(
        () => document.querySelector(".app")?.getAttribute("data-theme") === "custom"
      );
      await capture("custom");
      await label("Tamaño de texto").selectOption("2");
      await page.waitForFunction(() =>
        document.querySelector(".app")?.getAttribute("style")?.includes("--font-scale: 2")
      );
      for (const name of ["Inicio", "Lista", "Plan", "Biblioteca"]) {
        await nav(name);
        await capture("200-" + name, false);
      }
      await settings();
      await geometry("200-settings");
      await label("Tamaño de texto").selectOption("1");
      await page.waitForFunction(() =>
        document.querySelector(".app")?.getAttribute("style")?.includes("--font-scale: 1")
      );
      await nav("Biblioteca");
      await label("Privados").check();
      await page.getByRole("heading", { name: secret, exact: true }).waitFor();
      await label("Privados").uncheck();
      await hidden();
      // Corrupt input must be refused without changing the existing workspace.
      await settings();
      await label("Importar respaldo v6").setInputFiles({
        name: "bad.json",
        mimeType: "application/json",
        buffer: Buffer.from('{"format":"backlog-quest-space","schemaVersion":6}'),
      });
      await page.getByRole("alert").waitFor();
      await nav("Biblioteca");
      await page.getByRole("heading", { name: fixture.activities[0].title, exact: true }).waitFor();
      const start = performance.now();
      await importData(largeFixture());
      await label("Espacio activo").selectOption("qa-large");
      await page.getByText("1000 resultados", { exact: true }).waitFor();
      const entry = Math.round(performance.now() - start);
      const filter = [],
        rank = [];
      for (let i = 0; i < 3; i++) {
        const t = performance.now();
        await label("Buscar").fill("0999");
        await page.getByText("1 resultados", { exact: true }).waitFor();
        filter.push(Math.round(performance.now() - t));
        await label("Buscar").fill("");
        await page.getByText("1000 resultados", { exact: true }).waitFor();
        const rt = performance.now();
        await nav("Lista");
        await b("Sugerida").click();
        await page.locator("article.queue-card").first().waitFor();
        rank.push(Math.round(performance.now() - rt));
        assert.equal(await page.locator("article.queue-card").count(), 5);
        await nav("Biblioteca");
      }
      const st = performance.now();
      await b("+ Juego").click();
      await label("Título", d()).fill("Nuevo benchmark");
      await b("Guardar", d()).click();
      await page.getByText("1001 resultados", { exact: true }).waitFor();
      const save = Math.round(performance.now() - st),
        rt = performance.now();
      await page.reload();
      await nav("Biblioteca");
      await page.getByText("1001 resultados", { exact: true }).waitFor();
      const reload = Math.round(performance.now() - rt);
      benchmarks.push({
        activities: 1000,
        parts: 2000,
        accesses: 2000,
        historicalRuns: 250,
        sessions: 250,
        entry,
        filter,
        rank,
        save,
        reload,
      });
      assert.ok(
        entry < 8000 && Math.max(...filter, ...rank) < 3000 && save < 5000 && reload < 5000,
        "Relational workload budget exceeded"
      );
    }
    assert.deepEqual(errors, [], width + " page errors");
    await ctx.close();
    console.log("B6.04 integral", width, theme, "OK");
  } finally {
    await browser.close();
  }
}
await writeFile(output + "/benchmark.json", JSON.stringify(benchmarks, null, 2) + "\n");
console.log("Relational benchmark:", JSON.stringify(benchmarks));
