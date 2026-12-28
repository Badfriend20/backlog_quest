import { projectSpaceForSmoke, packSmokeSpace } from "./space-smoke-helpers.mjs";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { chromium } from "playwright";
import { createRequire } from "node:module";
const browser = await chromium.launch();
const base = "http://127.0.0.1:4173/";
const key = "backlog-quest:data:v5";
const out = "artifacts/v3";
const axePath = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const read = async profile =>
  projectSpaceForSmoke(
    JSON.parse(
      await fs.readFile("public/examples/backlog-quest-ejemplo-" + profile + ".json", "utf8")
    )
  );
const results = [];
async function context(data, options = {}) {
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    acceptDownloads: true,
    ...options,
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.addInitScript(
    ({ data, key }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(data));
    },
    { data: packSmokeSpace(data), key }
  );
  await page.goto(base);
  await page.locator("main h1").waitFor();
  return { ctx, page, errors };
}
async function navigate(page, index, mobile = false) {
  if (!mobile) {
    await page.locator(".sidebar nav button").nth(index).click();
    return;
  }
  if (index < 4) {
    await page.locator(".mobile-bottom-nav button").nth(index).click();
    return;
  }
  await page.locator(".mobile-bottom-nav button").nth(4).click();
  await page
    .getByRole("dialog", { name: "Más secciones" })
    .locator("nav button")
    .nth(index - 4)
    .click();
}
async function inspectPriorityPair(card, width) {
  const measurements = await card.locator(".library-card-status").evaluate(row => {
    const status = row.querySelector(":scope > span");
    const trigger = row.querySelector("button[aria-haspopup='menu']");
    const face = row.querySelector("[data-priority-face]");
    const bounds = node => {
      const { x, y, width, height, right } = node.getBoundingClientRect();
      return { x, y, width, height, right };
    };
    return { status: bounds(status), trigger: bounds(trigger), face: bounds(face) };
  });
  const { status, trigger, face } = measurements;
  const message = `Chips a ${width}px: ${JSON.stringify(measurements)}`;
  assert.ok(Math.abs(status.y + status.height / 2 - (face.y + face.height / 2)) < 1, message);
  assert.ok(status.right <= face.x, message);
  assert.ok(trigger.width >= 44 && trigger.height >= 44 && face.height < trigger.height, message);
  return measurements;
}
async function inspect(page, label) {
  await page.addScriptTag({ path: axePath });
  const result = await page.evaluate(async () => {
    const r = await globalThis.axe.run(globalThis.document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] },
    });
    return r.violations.map(v => ({
      id: v.id,
      impact: v.impact,
      nodes: v.nodes.map(n => ({ target: n.target, summary: n.failureSummary })).slice(0, 4),
      count: v.nodes.length,
    }));
  });
  const bounds = await page.evaluate(() => ({
    width: globalThis.innerWidth,
    scroll: globalThis.document.documentElement.scrollWidth,
  }));
  results.push({ label, bounds, violations: result });
  await page.screenshot({ path: out + "/phase7-" + label + ".png", animations: "disabled" });
  console.log(
    "PHASE7_A11Y " +
      JSON.stringify({
        label,
        bounds,
        violations: result.map(v => ({ id: v.id, count: v.count, impact: v.impact })),
      })
  );
}
function seedPrivate(data) {
  const game = data.games.find(g => g.private) ?? data.games.at(-1);
  const publicGame = data.games.find(g => g.id !== game.id && !g.private);
  game.private = true;
  game.archived = false;
  game.title = "PRIVADO-CENTINELA-7129";
  game.tags = ["ETIQUETA-PRIVADA-7129"];
  game.notes = "NOTAS-PRIVADAS-7129";
  game.status = "Disponible";
  publicGame.dependencies = [game.id];
  const active = data.missions.find(m => m.status === "active");
  if (active) {
    game.playthroughs = [
      {
        ...publicGame.playthroughs[0],
        id: "private-journey",
        number: 1,
        copyId: game.copies[0]?.id,
        contentId: game.contents[0]?.id,
        platform: "Canal",
        device: "Recurso",
        status: "Terminado",
        startedAt: "2025-01-01",
        finishedAt: "2025-02-01",
        notes: "NOTAS-PRIVADAS-7129",
      },
    ];
    const copy = game.copies[0];
    const content = game.contents[0];
    Object.assign(active, {
      gameId: game.id,
      copyId: copy?.id,
      contentId: content?.id,
      contentTitle: "CONTENIDO-PRIVADO-7129",
      playthroughId: "private-journey",
    });
  }
  data.activityLog.unshift({
    id: "private-log",
    type: "test",
    gameId: game.id,
    missionId: null,
    at: "2026-01-01",
    description: game.title + " NOTAS-PRIVADAS-7129",
  });
  data.preferences.hidePrivateByDefault = true;
  data.preferences.queueFilters = undefined;
  return { game, publicGame };
}
async function assertHidden(page) {
  const text = await page.locator("main").innerText();
  assert.ok(
    !/PRIVADO-CENTINELA-7129|NOTAS-PRIVADAS-7129|CONTENIDO-PRIVADO-7129|ETIQUETA-PRIVADA-7129/.test(
      text
    ),
    "Fuga visible de privacidad"
  );
}
try {
  const data = await read("videojuegos");
  data.preferences.activeView = "dashboard";
  const { game } = seedPrivate(data);
  const { ctx, page, errors } = await context(data, { reducedMotion: "reduce" });
  assert.equal(
    await page.locator(".storage-alert").count(),
    0,
    "El escenario debe cargar los datos sintéticos, no el respaldo inicial"
  );
  for (let i = 0; i < 6; i++) {
    await navigate(page, i);
    await assertHidden(page);
  }
  await navigate(page, 2);
  await page.getByRole("button", { name: "Buscar globalmente" }).click();
  const search = page.getByRole("dialog");
  await search.locator("input").fill(game.title);
  await search.getByText("Sin coincidencias.", { exact: true }).waitFor();
  await page.keyboard.press("Escape");
  await search.waitFor({ state: "hidden" });
  await page.getByRole("button", { name: /^Filtros/ }).click();
  const libraryFilter = page.getByRole("dialog", { name: "Filtros" });
  await libraryFilter.getByRole("textbox", { name: "Buscar en biblioteca" }).fill(game.title);
  await libraryFilter.getByText("Filtros avanzados", { exact: true }).click();
  await libraryFilter.getByLabel("Mostrar privados", { exact: true }).check();
  await libraryFilter.getByRole("button", { name: "Ver resultados" }).click();
  await libraryFilter.waitFor({ state: "hidden" });
  await page.getByRole("button", { name: "Abrir " + game.title, exact: true }).waitFor();
  await page.getByRole("button", { name: /^Filtros/ }).click();
  await libraryFilter.getByText("Filtros avanzados", { exact: true }).click();
  await libraryFilter.getByLabel("Mostrar privados", { exact: true }).uncheck();
  await libraryFilter.getByRole("button", { name: "Ver resultados" }).click();
  await libraryFilter.waitFor({ state: "hidden" });
  await page.getByRole("button", { name: /^Filtros/ }).click();
  await libraryFilter.getByRole("textbox", { name: "Buscar en biblioteca" }).fill("");
  await libraryFilter.getByRole("button", { name: "Ver resultados" }).click();
  await libraryFilter.waitFor({ state: "hidden" });
  await assertHidden(page);
  await navigate(page, 4);
  await page.getByPlaceholder("Buscar en el historial").fill(game.title);
  assert.equal(
    await page.getByRole("button", { name: "Exportar historial CSV" }).isDisabled(),
    true
  );
  await navigate(page, 3);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exportar calendario ICS" }).click();
  assert.ok(!(await fs.readFile(await (await download).path(), "utf8")).includes(game.title));
  await navigate(page, 2);
  await page.getByRole("button", { name: "+ Juego", exact: true }).click();
  const editor = page.getByRole("dialog", { name: "Agregar juego", exact: true });
  await editor.getByLabel("Nombre", { exact: true }).fill("Borrador protegido");
  await editor.getByRole("button", { name: "Más datos" }).click();
  const tabs = editor.getByRole("tab");
  await tabs.first().focus();
  await page.keyboard.press("ArrowRight");
  assert.equal(await tabs.nth(1).getAttribute("aria-selected"), "true");
  await page.keyboard.press("End");
  assert.equal(await tabs.nth(2).getAttribute("aria-selected"), "true");
  await page.keyboard.press("Home");
  assert.equal(await tabs.first().getAttribute("aria-selected"), "true");
  await tabs.nth(1).click();
  await editor.getByRole("button", { name: "Configurar", exact: true }).click();
  const nested = page.getByRole("dialog", { name: "Opciones de agregado rápido", exact: true });
  await nested.waitFor();
  await page.keyboard.press("Shift+Tab");
  assert.ok(await nested.evaluate(el => el.contains(globalThis.document.activeElement)));
  await inspect(page, "nested-modal");
  await page.keyboard.press("Escape");
  await nested.waitFor({ state: "hidden" });
  assert.ok(await editor.evaluate(el => el.contains(globalThis.document.activeElement)));
  page.once("dialog", d => d.dismiss());
  await page.keyboard.press("Escape");
  await editor.waitFor();
  page.once("dialog", d => d.accept());
  await page.keyboard.press("Escape");
  await editor.waitFor({ state: "hidden" });
  assert.deepEqual(errors, []);
  await ctx.close();
  for (const config of [
    { width: 360, height: 780, theme: "midnight", profile: "videojuegos" },
    { width: 390, height: 844, theme: "light", profile: "generico" },
    { width: 768, height: 1024, theme: "forest", profile: "lectura" },
    { width: 1280, height: 800, theme: "graphite", profile: "videojuegos" },
  ]) {
    const data = await read(config.profile);
    data.preferences.activeView = "dashboard";
    data.preferences.theme = config.theme;
    const mobile = config.width < 760;
    const { ctx, page, errors } = await context(data, {
      viewport: { width: config.width, height: config.height },
      hasTouch: mobile,
      isMobile: mobile,
      reducedMotion: "reduce",
    });
    for (let i = 0; i < 7; i++) {
      await navigate(page, i, mobile);
      await inspect(page, config.width + "-" + config.theme + "-" + i);
      if (i === 6) {
        const entries = page.locator(".settings-index-entry");
        assert.equal(await entries.count(), 16);
        assert.equal(await page.locator(".settings-detail-panel").count(), 0);
        const search = page.getByRole("textbox", { name: "Buscar en configuración" });
        await search.fill("actualización");
        assert.equal(await entries.count(), 1);
        await page.getByRole("button", { name: "Actualizaciones", exact: true }).click();
        const card = page.locator(".update-settings");
        const update = card.getByRole("button", { name: "Buscar actualizaciones", exact: true });
        await update.waitFor();
        const bounds = await card.boundingBox();
        const buttonBounds = await update.boundingBox();
        assert.ok(bounds && buttonBounds);
        assert.ok(
          buttonBounds.x >= bounds.x &&
            buttonBounds.x + buttonBounds.width <= bounds.x + bounds.width
        );
        await update.click();
        await card
          .locator("output")
          .filter({ hasText: /Comprobación realizada|Actualización lista|No se pudo|No hay/ })
          .waitFor();
        await inspect(page, config.width + "-settings-update");
        await page.goBack();
        await entries.first().waitFor();
        assert.equal(await entries.count(), 16);
        await page.getByRole("button", { name: "Calendario", exact: true }).click();
        assert.equal(await page.getByText("Semanas visibles", { exact: true }).count(), 0);
        await page.getByRole("button", { name: "Volver a configuración", exact: true }).click();
        await entries.first().waitFor();
        const labels = await entries.evaluateAll(elements =>
          elements.map(element => element.getAttribute("aria-label"))
        );
        for (const name of labels.filter(
          label => label !== "Actualizaciones" && label !== "Calendario"
        )) {
          await page.getByRole("button", { name, exact: true }).click();
          const panel = page.locator(".settings-detail-panel > section");
          await panel.waitFor();
          const layout = await panel.evaluate(element => {
            const rect = element.getBoundingClientRect();
            const controls = Array.from(
              element.querySelectorAll("button, input:not([type=hidden]), select, textarea")
            ).filter(control => control.getClientRects().length);
            return {
              gap: parseFloat(globalThis.getComputedStyle(element).rowGap),
              contained: controls.every(control => {
                const bounds = control.getBoundingClientRect();
                return bounds.left >= rect.left - 1 && bounds.right <= rect.right + 1;
              }),
              overflow: globalThis.document.documentElement.scrollWidth > globalThis.innerWidth + 1,
            };
          });
          assert.ok(layout.gap >= 10, name + ": separación vertical");
          assert.ok(layout.contained && !layout.overflow, name + ": desbordamiento de controles");
          await page.getByRole("button", { name: "Volver a configuración", exact: true }).click();
          await entries.first().waitFor();
        }
      }
      if (i === 0) {
        await page.getByRole("button", { name: "Personalizar inicio", exact: true }).click();
        const picker = page.getByRole("dialog", { name: "Personalizar inicio", exact: true });
        await picker.waitFor();
        const toggle = picker.getByRole("switch", { name: "Indicadores", exact: true });
        const initial = await toggle.isChecked();
        await toggle.click();
        assert.equal(await page.locator(".metric-grid").count(), initial ? 0 : 1);
        await toggle.click();
        await page.keyboard.press("Escape");
        await picker.waitFor({ state: "hidden" });
        if (mobile && initial) {
          await page.evaluate(() => globalThis.scrollTo(0, 0));
          const metrics = await page.locator(".metric-grid").boundingBox();
          assert.ok(metrics && metrics.y >= 0 && metrics.y + metrics.height < config.height - 48);
        }
        const score = page.locator(".quest-list details").first();
        if (await score.count()) {
          await score.locator("summary").click();
          assert.ok((await score.locator("dd").count()) >= 6);
          await inspect(page, config.width + "-home-score-open");
          await score.locator("summary").click();
        }
      }
    }
    assert.deepEqual(errors, []);
    await ctx.close();
  }
  for (const width of [360, 383, 384, 412]) {
    const data = await read("videojuegos");
    data.preferences.activeView = "dashboard";
    const { ctx, page, errors } = await context(data, {
      viewport: { width, height: 823 },
      hasTouch: true,
      isMobile: true,
      reducedMotion: "reduce",
    });
    const toolbar = page.locator(".topbar-actions");
    const buttons = await toolbar.locator(":scope > button").evaluateAll(elements =>
      elements.map(element => {
        const rect = element.getBoundingClientRect();
        return {
          top: Math.round(rect.top),
          left: rect.left,
          right: rect.right,
          height: rect.height,
        };
      })
    );
    assert.equal(buttons.length, 4);
    assert.equal(new Set(buttons.map(button => button.top)).size, width >= 384 ? 1 : 2);
    assert.ok(
      buttons.every(button => button.left >= 0 && button.right <= width && button.height >= 44)
    );
    const labelLines = await toolbar.locator(".home-customize").evaluate(element => {
      const range = globalThis.document.createRange();
      const text = Array.from(element.childNodes).find(node => node.nodeType === 3);
      if (!text) return 0;
      range.selectNodeContents(text);
      return new Set(Array.from(range.getClientRects()).map(rect => Math.round(rect.top))).size;
    });
    assert.equal(labelLines, 1, "Personalizar debe conservar su texto en una sola línea");
    await page.screenshot({
      path: out + "/home-toolbar-" + width + ".png",
      animations: "disabled",
    });
    await toolbar.getByRole("button", { name: "Personalizar inicio", exact: true }).click();
    const picker = page.getByRole("dialog", { name: "Personalizar inicio", exact: true });
    await picker.waitFor();
    await inspect(page, width + "-home-customize");
    await page.keyboard.press("Escape");
    await picker.waitFor({ state: "hidden" });
    for (const index of [1, 2, 3]) {
      await navigate(page, index, true);
      const actions = toolbar.locator(":scope > button");
      assert.equal(await actions.count(), index === 2 ? 3 : 4);
      assert.equal(await actions.nth(1).innerText(), "Acciones");
      const rows = await actions.evaluateAll(elements =>
        elements.map(element => {
          const rect = element.getBoundingClientRect();
          return {
            top: Math.round(rect.top),
            height: rect.height,
            left: rect.left,
            right: rect.right,
          };
        })
      );
      assert.equal(new Set(rows.map(row => row.top)).size, index !== 2 && width < 384 ? 2 : 1);
      assert.ok(rows.every(row => row.height >= 44 && row.left >= 0 && row.right <= width));
      await page.screenshot({
        path: out + "/shared-toolbar-" + width + "-" + index + ".png",
        animations: "disabled",
      });
    }
    assert.deepEqual(errors, []);
    await ctx.close();
  }
  for (const width of [360, 384, 412]) {
    const data = await read("videojuegos");
    data.preferences.activeView = "queue";
    const { ctx, page, errors } = await context(data, {
      viewport: { width, height: 780 },
      hasTouch: true,
      isMobile: true,
      reducedMotion: "reduce",
    });
    const switchMode = async mode => {
      await page.getByRole("button", { name: "Vista de lista", exact: true }).click();
      const panel = page.getByRole("dialog", { name: "Vista de lista" });
      assert.equal(await panel.getByRole("button", { name: "Ambas", exact: true }).count(), 0);
      const option = panel.getByRole("button", { name: mode, exact: true });
      await option.click();
      assert.equal(await panel.isVisible(), true);
      assert.equal(await option.getAttribute("aria-pressed"), "true");
      assert.equal(
        await panel
          .getByRole("button", { name: mode === "Manual" ? "Sugerida" : "Manual" })
          .getAttribute("aria-pressed"),
        "false"
      );
      await panel.getByRole("button", { name: "Listo", exact: true }).click();
      await panel.waitFor({ state: "hidden" });
    };
    for (const mode of ["Sugerida", "Manual"]) {
      await switchMode(mode);
      await page.evaluate(() => globalThis.scrollTo(0, 0));
      const card = page.locator(mode === "Manual" ? ".queue-row" : ".rotation-list > li").first();
      await card.waitFor();
      const bounds = await card.boundingBox();
      assert.ok(
        bounds && bounds.y < 360,
        "La primera actividad debe aparecer antes de 360 px: " +
          JSON.stringify({ width, mode, bounds })
      );
      assert.ok(bounds && bounds.y + 80 < 700, "El título debe verse en la primera pantalla");
      assert.equal(
        await page.locator(mode === "Manual" ? ".rotation-list" : ".full-queue").count(),
        0
      );
      await inspect(page, width + "-queue-" + mode);
    }
    if (width === 384) {
      const card = page.locator(".queue-row").first();
      const control = card.getByRole("button", { name: /^Administrar posición manual/ });
      const originalLabel = await control.getAttribute("aria-label");
      const fixed = originalLabel.endsWith(", fija");
      const firstAction = fixed ? "Liberar posición" : "Fijar posición";
      const reverseAction = fixed ? "Fijar posición" : "Liberar posición";
      const hit = await control.boundingBox();
      assert.ok(hit && hit.height >= 44 && hit.width >= 44);
      await control.tap();
      const panel = page.getByRole("dialog", { name: /^Posición manual ·/ });
      await inspect(page, width + "-queue-position");
      await panel.getByRole("button", { name: firstAction, exact: true }).tap();
      await panel.waitFor({ state: "hidden" });
      assert.notEqual(await control.getAttribute("aria-label"), originalLabel);
      await control.tap();
      await panel.getByRole("button", { name: reverseAction, exact: true }).tap();
      await panel.waitFor({ state: "hidden" });
      assert.equal(await control.getAttribute("aria-label"), originalLabel);
    }
    await page.getByRole("button", { name: "Vista de lista", exact: true }).click();
    const modePanel = page.getByRole("dialog", { name: "Vista de lista" });
    await modePanel.getByRole("button", { name: "Sugerida", exact: true }).click();
    await modePanel.getByRole("button", { name: "Manual", exact: true }).click();
    assert.equal(await modePanel.isVisible(), true);
    assert.equal(
      await modePanel.getByRole("button", { name: "Manual" }).getAttribute("aria-pressed"),
      "true"
    );
    await inspect(page, width + "-queue-help");
    await page.keyboard.press("Escape");
    await page.getByRole("dialog", { name: "Vista de lista" }).waitFor({ state: "hidden" });
    await page.getByRole("button", { name: "Filtros", exact: true }).click();
    const filtersPanel = page.getByRole("dialog", { name: "Filtros" });
    const mainFilters = filtersPanel.locator(".filter-panel");
    const controls = await mainFilters.locator("select").evaluateAll(elements =>
      elements.map(element => {
        const rect = element.getBoundingClientRect();
        return {
          top: Math.round(rect.top),
          left: rect.left,
          right: rect.right,
          height: rect.height,
        };
      })
    );
    assert.equal(controls.length, 5);
    assert.equal(controls[0].top, controls[1].top);
    assert.equal(controls[2].top, controls[3].top);
    assert.ok(controls.every(control => control.height >= 44 && control.right <= width));
    assert.equal(
      await mainFilters.getByRole("combobox", { name: "Etiqueta", exact: true }).count(),
      1
    );
    const advanced = filtersPanel.locator("details");
    assert.equal(await advanced.getAttribute("open"), null);
    const action = filtersPanel.getByRole("button", { name: "Ver resultados" });
    const actionBox = await action.boundingBox();
    assert.ok(actionBox && actionBox.y + actionBox.height <= 780);
    const compactHeight = await filtersPanel.evaluate(element => element.scrollHeight);
    await inspect(page, width + "-queue-filters");
    await advanced.locator("summary").click();
    await advanced
      .getByRole("combobox", { name: "Dependencias", exact: true })
      .selectOption("blocked");
    assert.equal(await advanced.locator(".disclosure-value").innerText(), "1");
    assert.ok((await filtersPanel.evaluate(element => element.scrollHeight)) > compactHeight);
    await inspect(page, width + "-queue-filters-advanced");
    await advanced.locator("summary").click();
    assert.equal(await advanced.getAttribute("open"), null);
    await action.click();
    await filtersPanel.waitFor({ state: "hidden" });
    await page.getByRole("button", { name: "Filtros (1)", exact: true }).click();
    assert.equal(await advanced.locator(".disclosure-value").innerText(), "1");
    await advanced.locator("summary").click();
    assert.equal(
      await advanced.getByRole("combobox", { name: "Dependencias", exact: true }).inputValue(),
      "blocked"
    );
    await filtersPanel.getByRole("button", { name: "Limpiar filtros", exact: true }).click();
    assert.equal(
      await advanced.getByRole("combobox", { name: "Dependencias", exact: true }).inputValue(),
      "all"
    );
    await action.click();
    await filtersPanel.waitFor({ state: "hidden" });
    await page.getByRole("button", { name: "Organizar selección" }).click();
    await inspect(page, width + "-queue-organize");
    await page.keyboard.press("Escape");
    await page.getByRole("dialog", { name: "Organizar selección" }).waitFor({ state: "hidden" });
    await switchMode("Sugerida");
    await page.getByRole("button", { name: "Simular y ajustar rotación" }).click();
    const sim = page.getByRole("dialog", { name: "Simular y ajustar rotación" });
    assert.equal(await sim.locator('input[type="date"]').count(), 0);
    assert.equal(await sim.getByRole("button", { name: /^Filtros/ }).count(), 0);
    const weights = sim.getByRole("region", { name: "Pesos de rotación" });
    const weightDisclosure = weights.locator("details");
    assert.equal(await weightDisclosure.getAttribute("open"), null);
    await inspect(page, width + "-queue-simulator-collapsed");
    await weightDisclosure.locator("summary").click();
    const weightFields = await weights.locator(".weight-field").evaluateAll(elements =>
      elements.map(element => {
        const rect = element.getBoundingClientRect();
        return {
          top: Math.round(rect.top),
          left: rect.left,
          right: rect.right,
        };
      })
    );
    assert.equal(weightFields.length, 6);
    for (let i = 0; i < weightFields.length; i += 2) {
      assert.equal(weightFields[i].top, weightFields[i + 1].top);
      assert.ok(weightFields[i].left >= 0 && weightFields[i + 1].right <= width);
    }
    await inspect(page, width + "-queue-simulator");
    const helpButtons = weights.getByRole("button", { name: /^Ayuda:/ });
    assert.equal(await helpButtons.count(), 6);
    for (let i = 0; i < 6; i++) {
      await helpButtons.nth(i).click();
      assert.equal(await helpButtons.nth(i).getAttribute("aria-expanded"), "true");
      assert.equal(await weights.locator(".weight-help:visible").count(), 1);
    }
    await inspect(page, width + "-queue-simulator-help");
    await helpButtons.last().click();
    assert.equal(await weights.locator(".weight-help:visible").count(), 0);
    const comparison = sim.getByRole("region", { name: "Comparación de rankings" });
    const simRows = comparison.locator(".comparison-list > li");
    assert.ok((await simRows.count()) > 0);
    assert.equal(
      await simRows.count(),
      await simRows.evaluateAll(
        elements => new Set(elements.map(element => element.dataset.reorderId)).size
      )
    );
    await comparison.getByRole("button", { name: "Actual", exact: true }).click();
    await comparison.getByRole("button", { name: "Simulado", exact: true }).click();
    await weightDisclosure.locator("summary").click();
    assert.equal(await weights.locator("input:visible").count(), 0);
    await comparison.scrollIntoViewIfNeeded();
    await inspect(page, width + "-queue-simulator-comparison");
    await page.keyboard.press("Escape");
    await page
      .getByRole("dialog", { name: "Simular y ajustar rotación" })
      .waitFor({ state: "hidden" });
    assert.deepEqual(errors, []);
    await ctx.close();
  }
  for (const width of [360, 384, 412, 1280]) {
    const data = await read("videojuegos");
    data.preferences.activeView = "library";
    const { ctx, page, errors } = await context(data, {
      viewport: { width, height: 780 },
      hasTouch: width < 760,
      isMobile: width < 760,
      reducedMotion: "reduce",
    });
    const cards = page.locator(".library-activity-card");
    await cards.first().waitFor();
    const first = await cards.first().boundingBox();
    const second = await cards.nth(1).boundingBox();
    assert.ok(first && first.y < 420);
    assert.ok(first && second);
    const grid = page.locator(".library-grid-mode");
    const columns = await grid.evaluate(el => globalThis.getComputedStyle(el).gridTemplateColumns);
    const positions = await cards.evaluateAll(elements =>
      elements.slice(0, 2).map(element => ({ x: element.offsetLeft, y: element.offsetTop }))
    );
    const [firstPosition, secondPosition] = positions;
    const sameRow = firstPosition.y === secondPosition.y && secondPosition.x > firstPosition.x;
    assert.equal(
      sameRow,
      width >= 384,
      `Cuadrícula ${width}px: ${columns}; ${JSON.stringify(positions)}`
    );
    const toolbar = page.locator(".topbar-actions");
    const searchAction = await toolbar
      .getByRole("button", { name: "Buscar globalmente" })
      .boundingBox();
    const layoutAction = await toolbar.getByRole("button", { name: "Cuadrícula" }).boundingBox();
    assert.ok(searchAction && layoutAction);
    assert.equal(Math.abs(searchAction.y - layoutAction.y) < 1, width >= 384);
    assert.equal(await page.getByRole("textbox", { name: "Buscar en biblioteca" }).count(), 0);
    const available = cards.filter({
      has: page.getByRole("button", { name: "Abrir Cartógrafos del vacío", exact: true }),
    });
    await available.waitFor();
    const initialPair = await inspectPriorityPair(available, width);
    assert.ok(Math.abs(initialPair.status.height - initialPair.face.height) < 1);
    const priority = available.getByRole("button", { name: /^Cambiar prioridad/ });
    if (width === 384) {
      await priority.click();
      await page.getByRole("menuitemradio", { name: "Media", exact: true }).click();
      await available.getByRole("button", { name: "Cambiar prioridad. Actual: Media" }).waitFor();
      const updatedPair = await inspectPriorityPair(available, width);
      assert.ok(Math.abs(initialPair.face.width - updatedPair.face.width) < 1);
      assert.ok(Math.abs(updatedPair.status.height - updatedPair.face.height) < 1);
      await priority.click();
      await page.getByRole("menuitemradio", { name: "Baja", exact: true }).click();
    }
    await inspect(page, width + "-library-grid");
    await page
      .locator(".topbar-actions")
      .getByRole("button", { name: "Lista", exact: true })
      .click();
    assert.equal(await page.locator(".library-list-mode").count(), 1);
    assert.ok((await cards.nth(1).boundingBox()).y > (await cards.first().boundingBox()).y);
    await inspectPriorityPair(available, width);
    await inspect(page, width + "-library-list");
    await page
      .locator(".topbar-actions")
      .getByRole("button", { name: "Cuadrícula", exact: true })
      .click();
    await page.getByRole("button", { name: "Filtros", exact: true }).click();
    const panel = page.getByRole("dialog", { name: "Filtros" });
    await panel.getByRole("textbox", { name: "Buscar en biblioteca" }).waitFor();
    const main = panel.getByRole("region", { name: "Filtros principales" });
    assert.equal(await main.locator("select").count(), 5);
    const filterPositions = await main.locator("select").evaluateAll(elements =>
      elements.slice(0, 2).map(element => {
        const { x, y } = element.getBoundingClientRect();
        return { x, y };
      })
    );
    assert.ok(
      Math.abs(filterPositions[0].y - filterPositions[1].y) < 1 &&
        filterPositions[1].x > filterPositions[0].x,
      "Estado y Prioridad deben compartir fila"
    );
    await inspect(page, width + "-library-filters");
    await panel.getByText("Filtros avanzados", { exact: true }).click();
    await inspect(page, width + "-library-filters-advanced");
    await panel.getByRole("button", { name: "Ver resultados" }).click();
    await panel.waitFor({ state: "hidden" });
    assert.equal(await page.getByRole("button", { name: "Colecciones inteligentes" }).count(), 0);
    assert.equal(
      await page.getByRole("button", { name: "Edición múltiple", exact: true }).count(),
      0
    );
    await page.getByRole("button", { name: "Acciones rápidas", exact: true }).click();
    const actions = page.getByRole("dialog", { name: "Acciones rápidas" });
    await actions.getByRole("button", { name: "Edición múltiple", exact: true }).click();
    await actions.waitFor({ state: "hidden" });
    await cards.first().locator('input[type="checkbox"]').check();
    await page.getByRole("button", { name: "Editar selección", exact: true }).click();
    await inspect(page, width + "-library-bulk");
    await page.keyboard.press("Escape");
    await page.getByRole("dialog", { name: "Editar selección" }).waitFor({ state: "hidden" });
    await page.getByRole("button", { name: "Cancelar selección" }).click();
    assert.deepEqual(errors, []);
    await ctx.close();
  }
  const large = await read("generico");
  const sample = large.games.find(g => g.copies.length && g.contents.length);
  const q = large.queue.find(q => q.gameId === sample.id) ?? large.queue[0];
  large.games = Array.from({ length: 1000 }, (_, i) => ({
    ...structuredClone(sample),
    id: "large-" + i,
    title: "Registro " + String(i).padStart(4, "0"),
    private: false,
    archived: false,
    dependencies: [],
    copies: Array.from({ length: 2 }, (_, j) => ({
      ...sample.copies[0],
      id: "copy-" + i + "-" + j,
    })),
    contents: [{ ...sample.contents[0], id: "content-" + i }],
    playthroughs: Array.from({ length: 3 }, (_, j) => ({
      id: "journey-" + i + "-" + j,
      number: j + 1,
      copyId: "copy-" + i + "-0",
      contentId: "content-" + i,
      platform: sample.copies[0].library,
      device: sample.copies[0].device,
      deviceId: sample.copies[0].deviceIds?.[0],
      status: "Terminado",
      startedAt: "2025-01-01",
      finishedAt: "2025-02-01",
      notes: "",
    })),
  }));
  large.queue = large.games.map((g, i) => ({
    ...q,
    gameId: g.id,
    position: i + 1,
    state: "queued",
    pinned: false,
    pinnedPosition: null,
    preferredCopyId: g.copies[0].id,
    preferredDeviceId: g.copies[0].deviceIds[0],
  }));
  large.missions = [];
  large.scheduleRules = [];
  large.scheduleOverrides = [];
  large.activityLog = [];
  large.preferences.activeView = "library";
  const start = Date.now();
  const big = await context(large);
  const timings = { loadMs: Date.now() - start };
  await big.page.getByRole("heading", { name: "1000 resultados", exact: true }).waitFor();
  assert.equal(await big.page.getByRole("button", { name: /^Abrir Registro / }).count(), 60);
  let stamp = Date.now();
  const bigFilters = big.page.getByRole("dialog", { name: "Filtros" });
  await big.page.getByRole("button", { name: /^Filtros/ }).click();
  await bigFilters.getByRole("textbox", { name: "Buscar en biblioteca" }).fill("Registro 0999");
  await bigFilters.getByRole("button", { name: "Ver resultados" }).click();
  await bigFilters.waitFor({ state: "hidden" });
  await big.page.getByRole("button", { name: "Abrir Registro 0999", exact: true }).waitFor();
  timings.searchMs = Date.now() - stamp;
  await big.page.getByRole("button", { name: /^Filtros/ }).click();
  await bigFilters.getByRole("textbox", { name: "Buscar en biblioteca" }).fill("");
  await bigFilters.getByRole("button", { name: "Ver resultados" }).click();
  await bigFilters.waitFor({ state: "hidden" });
  stamp = Date.now();
  await navigate(big.page, 1);
  await big.page.getByRole("button", { name: "Vista de lista", exact: true }).click();
  await big.page.getByRole("button", { name: "Manual", exact: true }).click();
  await big.page
    .getByRole("dialog", { name: "Vista de lista" })
    .getByRole("button", { name: "Listo", exact: true })
    .click();
  await big.page.getByRole("dialog", { name: "Vista de lista" }).waitFor({ state: "hidden" });
  await big.page.locator(".queue-row").first().waitFor();
  assert.equal(await big.page.locator(".queue-row").count(), 60);
  timings.queueMs = Date.now() - stamp;
  stamp = Date.now();
  await navigate(big.page, 4);
  await big.page.getByRole("button", { name: "Exportar historial CSV" }).waitFor();
  assert.equal(await big.page.locator(".table-wrap tbody tr").count(), 60);
  timings.historyMs = Date.now() - stamp;
  const csvDownload = big.page.waitForEvent("download");
  await big.page.getByRole("button", { name: "Exportar historial CSV" }).click();
  const csv = await fs.readFile(await (await csvDownload).path(), "utf8");
  assert.equal(csv.trim().split("\r\n").length, 3001);
  assert.deepEqual(big.errors, []);
  assert.deepEqual(
    results.filter(
      result => result.violations.length || result.bounds.scroll > result.bounds.width + 2
    ),
    [],
    "Regresión de accesibilidad o desbordamiento en las vistas auditadas"
  );
  await big.ctx.close();
  console.log("PHASE7_LARGE " + JSON.stringify(timings));
  await fs.writeFile(out + "/phase7-large.json", JSON.stringify(timings, null, 2));
} finally {
  await fs.writeFile(out + "/phase7-a11y.json", JSON.stringify(results, null, 2));
  await browser.close();
}
