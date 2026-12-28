import {
  installSpaceReader,
  projectSpaceForSmoke,
  packSmokeSpace,
} from "./space-smoke-helpers.mjs";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { chromium } from "playwright";
const browser = await chromium.launch();
const base = "http://127.0.0.1:4173/";
const seed = projectSpaceForSmoke(
  JSON.parse(await fs.readFile("public/examples/backlog-quest-ejemplo-videojuegos.json", "utf8"))
);
seed.preferences.activeView = "queue";
const now = new Date();
const dateKey = date =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const today = dateKey(now);
for (const mission of seed.missions) mission.startedAt = "2020-01-01";
seed.scheduleRules[0].sessions = [
  { weekday: now.getDay(), slotId: "first" },
  { weekday: now.getDay(), slotId: "second" },
];
seed.scheduleRules[1].sessions = [];
seed.scheduleRules[2].sessions = [];
const candidates = seed.queue.filter(
  item => item.state === "queued" && !seed.games.find(g => g.id === item.gameId).private
);
for (const g of seed.games) g.dependencies = [];
const target = seed.games.find(g => g.id === candidates.at(-1).gameId);
const context = await browser.newContext({
  viewport: { width: 1280, height: 900 },
  acceptDownloads: true,
});
const page = await context.newPage();
await installSpaceReader(page);
const errors = [];
page.on("pageerror", error => errors.push(error.message));
page.on("dialog", dialog => dialog.accept("5"));
const install = async (p, data) =>
  p.addInitScript(value => {
    if (!localStorage.getItem("backlog-quest:data:v5"))
      localStorage.setItem("backlog-quest:data:v5", JSON.stringify(value));
  }, packSmokeSpace(data));
await install(page, seed);
await page.addInitScript(() => {
  const animate = globalThis.Element.prototype.animate;
  globalThis.Element.prototype.animate = function (frames, options) {
    if (this.matches("[data-reorder-id]")) {
      this.dataset.reorderAnimated = "true";
    }
    return animate.call(this, frames, options);
  };
});
const state = () => page.evaluate(() => globalThis.readQuestSmoke("backlog-quest:data:v5"));
const button = name => page.getByRole("button", { name, exact: true });
const go = async index => page.locator(".sidebar nav button").nth(index).click();
const search = page.getByRole("textbox", { name: "Buscar en la lista", exact: true });
const switchMode = async (p, mode) => {
  await p.getByRole("button", { name: "Vista de lista", exact: true }).click();
  const panel = p.getByRole("dialog", { name: "Vista de lista" });
  const option = panel.getByRole("button", { name: mode, exact: true });
  await option.click();
  assert.equal(await panel.isVisible(), true);
  assert.equal(await option.getAttribute("aria-pressed"), "true");
  await panel.getByRole("button", { name: "Listo", exact: true }).click();
  await panel.waitFor({ state: "hidden" });
};
const queuePositions = data => Object.fromEntries(data.queue.map(i => [i.gameId, i.position]));
try {
  await page.goto(base);
  await page.getByRole("button", { name: /^Filtros/ }).click();
  await search.waitFor();
  const original = queuePositions(await state());
  await search.fill(target.title);
  await page.waitForFunction(
    value =>
      globalThis.readQuestSmoke("backlog-quest:data:v5").preferences.queueFilters?.query === value,
    target.title
  );
  await button("Ver resultados").click();
  await page.getByRole("dialog", { name: "Filtros" }).waitFor({ state: "hidden" });
  assert.equal(await page.locator(".rotation-list li").count(), 1);
  assert.equal(await page.locator(".full-queue").count(), 0);
  await button("Simular y ajustar rotación").click();
  const filteredSimulator = page.getByRole("dialog", { name: "Simular y ajustar rotación" });
  const filteredRows = filteredSimulator.locator(".comparison-list > li");
  assert.equal(await filteredRows.count(), 1);
  assert.equal(await filteredRows.locator(".comparison-title > strong").innerText(), target.title);
  assert.equal(await filteredRows.locator(".comparison-delta").innerText(), "Δ 0.00 pts");
  await page.keyboard.press("Escape");
  await filteredSimulator.waitFor({ state: "hidden" });
  await switchMode(page, "Manual");
  await page.locator(".queue-row").first().waitFor();
  assert.equal(await page.locator(".full-queue .queue-row").count(), 1);
  assert.equal(await page.locator(".rotation-list").count(), 0);
  await page.reload();
  await page.locator(".queue-row").first().waitFor();
  await page.getByRole("button", { name: /^Filtros/ }).click();
  await search.waitFor();
  assert.equal(await search.inputValue(), target.title);
  await search.fill("");
  await page.waitForFunction(
    () => globalThis.readQuestSmoke("backlog-quest:data:v5").preferences.queueFilters?.query === ""
  );
  await button("Ver resultados").click();
  await page.getByRole("dialog", { name: "Filtros" }).waitFor({ state: "hidden" });
  await switchMode(page, "Sugerida");
  await page.locator(".rotation-list details summary").first().click();
  assert.ok((await page.locator(".rotation-list details[open] dd").count()) >= 6);
  await button("Simular y ajustar rotación").click();
  const simulator = page.getByRole("dialog", { name: "Simular y ajustar rotación" });
  const weightDisclosure = simulator
    .getByRole("region", { name: "Pesos de rotación" })
    .locator("details");
  assert.equal(await weightDisclosure.getAttribute("open"), null);
  await weightDisclosure.locator("summary").click();
  const priorityHelp = simulator.getByRole("button", { name: "Ayuda: Prioridad", exact: true });
  await priorityHelp.click();
  assert.equal(await priorityHelp.getAttribute("aria-expanded"), "true");
  await simulator.getByText(/Alta 24, Media 12/).waitFor();
  await priorityHelp.click();
  assert.equal(await priorityHelp.getAttribute("aria-expanded"), "false");
  assert.equal(await simulator.locator('input[type="date"]').count(), 0);
  assert.equal(await simulator.getByRole("button", { name: /^Filtros/ }).count(), 0);
  assert.equal(await simulator.getByRole("textbox", { name: "Buscar en la lista" }).count(), 0);
  await page.getByLabel("Orden manual", { exact: true }).fill("2");
  const comparison = simulator.getByRole("region", { name: "Comparación de rankings" });
  const rows = comparison.locator(".comparison-list > li");
  assert.ok((await rows.count()) >= 1);
  const beforeCollapse = await rows.allInnerTexts();
  assert.equal(await weightDisclosure.locator(".disclosure-value").innerText(), "1/6");
  await weightDisclosure.locator("summary").click();
  assert.equal(await weightDisclosure.getAttribute("open"), null);
  assert.equal(await weightDisclosure.locator("input:visible").count(), 0);
  assert.deepEqual(await rows.allInnerTexts(), beforeCollapse);
  await weightDisclosure.locator("summary").click();
  assert.equal(await page.getByLabel("Orden manual", { exact: true }).inputValue(), "2");
  await comparison.getByRole("button", { name: "Actual", exact: true }).click();
  assert.equal(
    await comparison
      .getByRole("button", { name: "Actual", exact: true })
      .getAttribute("aria-pressed"),
    "true"
  );
  await comparison.getByRole("button", { name: "Simulado", exact: true }).click();
  assert.deepEqual(queuePositions(await state()), original);
  assert.equal((await state()).preferences.rotationWeights, undefined);
  await button("Descartar simulación").click();
  assert.equal(await page.getByLabel("Orden manual", { exact: true }).inputValue(), "1");
  assert.ok(
    (await rows.locator(".comparison-delta").allInnerTexts()).every(v => v === "Δ 0.00 pts")
  );
  await page.getByLabel("Orden manual", { exact: true }).fill("2");
  await weightDisclosure.locator("summary").click();
  await button("Guardar pesos").click();
  await page.waitForFunction(
    () =>
      globalThis.readQuestSmoke("backlog-quest:data:v5").preferences.rotationWeights
        ?.manualOrder === 2
  );
  await weightDisclosure.locator("summary").click();
  await button("Restablecer pesos").click();
  await button("Guardar pesos").click();
  await page.waitForFunction(
    () =>
      globalThis.readQuestSmoke("backlog-quest:data:v5").preferences.rotationWeights
        ?.manualOrder === 1
  );
  await page.screenshot({ path: "artifacts/v3/phase5-rotation.png", animations: "disabled" });
  await page.keyboard.press("Escape");
  await page
    .getByRole("dialog", { name: "Simular y ajustar rotación" })
    .waitFor({ state: "hidden" });
  await switchMode(page, "Manual");
  await button("Organizar selección").click();
  await page.getByRole("checkbox", { name: new RegExp(target.title) }).check();
  await button("Mover al principio").click();
  await page.waitForFunction(
    id =>
      globalThis.readQuestSmoke("backlog-quest:data:v5").queue.find(i => i.gameId === id)
        .position === 4,
    target.id
  );
  assert.equal((await state()).queue.find(i => i.pinned).position, 1);
  await page.locator(".full-queue [data-reorder-animated]").first().waitFor();
  await page.keyboard.press("Escape");
  await page.getByRole("dialog", { name: "Organizar selección" }).waitFor({ state: "hidden" });
  await button("Deshacer").click();
  await page.waitForFunction(
    ({ id, pos }) =>
      globalThis.readQuestSmoke("backlog-quest:data:v5").queue.find(i => i.gameId === id)
        .position === pos,
    { id: target.id, pos: original[target.id] }
  );
  // Keyboard movement through the same accessible handle as drag and drop.
  const handle = page.getByRole("button", {
    name: new RegExp("Mover " + target.title + " a otra posición"),
  });
  await handle.focus();
  await page.keyboard.press("Enter");
  await page.waitForFunction(
    id =>
      globalThis.readQuestSmoke("backlog-quest:data:v5").queue.find(i => i.gameId === id)
        .position === 5,
    target.id
  );
  assert.equal((await state()).queue.find(i => i.pinned).position, 1);
  // The position itself opens the pin control; no extra button or priority badge.
  const posBeforePin = await state();
  const targetRow = page.locator(`[data-reorder-id="${target.id}"]`);
  const positionControl = targetRow.getByRole("button", { name: /^Administrar posición manual/ });
  await positionControl.click();
  const pinDialog = page.getByRole("dialog", { name: `Posición manual · ${target.title}` });
  await pinDialog.getByRole("button", { name: "Fijar posición", exact: true }).click();
  await pinDialog.waitFor({ state: "hidden" });
  await page.waitForFunction(id => {
    const item = globalThis
      .readQuestSmoke("backlog-quest:data:v5")
      .queue.find(i => i.gameId === id);
    return item.pinned && item.pinnedPosition === 5;
  }, target.id);
  assert.ok((await positionControl.innerText()).includes("FIJO · 5"));
  assert.equal(
    await targetRow.getByRole("button", { name: "Subir", exact: true }).isDisabled(),
    true
  );
  assert.deepEqual(queuePositions(await state()), queuePositions(posBeforePin));
  await positionControl.click();
  await pinDialog.getByRole("button", { name: "Liberar posición", exact: true }).click();
  await pinDialog.waitFor({ state: "hidden" });
  await page.waitForFunction(id => {
    const item = globalThis
      .readQuestSmoke("backlog-quest:data:v5")
      .queue.find(i => i.gameId === id);
    return !item.pinned && item.pinnedPosition === null;
  }, target.id);
  assert.equal(
    await targetRow.getByRole("button", { name: "Subir", exact: true }).isDisabled(),
    false
  );
  assert.deepEqual(queuePositions(await state()), queuePositions(posBeforePin));
  // Review order and assignment are separate from persisted positions and journeys.
  const reviewPositions = queuePositions(await state());
  const beforeJourneys = (await state()).games.find(game => game.id === target.id).playthroughs;
  const resourceId = target.copies[0].deviceIds[0];
  await button(`Administrar dispositivo de ${target.title}`).click();
  const assignment = page.getByRole("dialog", { name: `Dispositivo · ${target.title}` });
  await assignment.getByLabel("Dispositivo para la próxima partida").selectOption(resourceId);
  await assignment.getByRole("button", { name: "Guardar asignación" }).click();
  await assignment.waitFor({ state: "hidden" });
  await page.waitForFunction(
    ({ id, resourceId }) => {
      const item = globalThis
        .readQuestSmoke("backlog-quest:data:v5")
        .queue.find(i => i.gameId === id);
      return item.deviceFixed && item.preferredDeviceId === resourceId;
    },
    { id: target.id, resourceId }
  );
  await button("Organizar selección").click();
  const review = page.getByRole("dialog", { name: "Organizar selección" });
  await review.getByLabel("Orden de revisión").selectOption("title");
  await review.getByLabel("Asignación").selectOption(resourceId);
  await review.getByRole("button", { name: "Revisar lista", exact: true }).click();
  await review.waitFor({ state: "hidden" });
  assert.equal(await page.locator(".full-queue .queue-row").count(), 1);
  await button("Organizar selección").click();
  await review.getByRole("button", { name: "Prioridad", exact: true }).click();
  await review.getByRole("button", { name: "Seleccionar resultados", exact: true }).click();
  await review.getByLabel("Nueva prioridad").selectOption("Baja");
  await review.getByRole("button", { name: "Aplicar prioridad (1)", exact: true }).click();
  await page.waitForFunction(
    id =>
      globalThis.readQuestSmoke("backlog-quest:data:v5").games.find(game => game.id === id)
        .priority === "Baja",
    target.id
  );
  await review.getByRole("button", { name: "Dispositivo", exact: true }).click();
  await review.getByRole("button", { name: "Seleccionar resultados", exact: true }).click();
  await review.getByLabel("Dispositivo para la selección").selectOption("@auto");
  await review.getByRole("button", { name: "Aplicar asignación (1)", exact: true }).click();
  await page.waitForFunction(
    id =>
      !globalThis.readQuestSmoke("backlog-quest:data:v5").queue.find(i => i.gameId === id)
        .deviceFixed,
    target.id
  );
  await page.keyboard.press("Escape");
  await review.waitFor({ state: "hidden" });
  assert.deepEqual(queuePositions(await state()), reviewPositions);
  assert.deepEqual(
    (await state()).games.find(game => game.id === target.id).playthroughs,
    beforeJourneys
  );
  await button("Todas las asignaciones").click();
  await button("Volver a orden manual").click();
  await go(5);
  const deviceBefore = await state();
  const device = deviceBefore.platforms[0];
  const deviceCard = page.locator(".platform-card").filter({
    has: page.getByRole("button", { name: "Editar " + device.name, exact: true }),
  });
  await deviceCard
    .getByRole("button", { name: `Cambiar prioridad de uso. Actual: ${device.priority}` })
    .click();
  await deviceCard.getByRole("menuitemradio", { name: "Baja", exact: true }).click();
  await page.waitForFunction(
    id =>
      globalThis.readQuestSmoke("backlog-quest:data:v5").platforms.find(item => item.id === id)
        .priority === "Baja",
    device.id
  );
  const deviceAfter = await state();
  assert.deepEqual(deviceAfter.platforms[0], { ...device, priority: "Baja" });
  assert.deepEqual(deviceAfter.games, deviceBefore.games);
  assert.deepEqual(deviceAfter.queue, deviceBefore.queue);
  assert.deepEqual(deviceAfter.missions, deviceBefore.missions);
  await button("Deshacer").click();
  await page.waitForFunction(
    ({ id, priority }) =>
      globalThis.readQuestSmoke("backlog-quest:data:v5").platforms.find(item => item.id === id)
        .priority === priority,
    { id: device.id, priority: device.priority }
  );
  const channel = seed.catalogs.platforms[0];
  await button("Ver juegos de " + channel.name).click();
  await page.getByRole("button", { name: /^Filtros/ }).click();
  const linkedFilters = page.getByRole("dialog", { name: "Filtros" });
  assert.equal(
    await linkedFilters.getByRole("combobox", { name: "Plataforma" }).inputValue(),
    channel.id
  );
  await linkedFilters.getByRole("button", { name: "Ver resultados" }).click();
  await linkedFilters.waitFor({ state: "hidden" });
  await go(3);
  const ruleBefore = (await state()).scheduleRules;
  const overridesBefore = (await state()).scheduleOverrides;
  const mission = seed.missions[0];
  assert.equal(
    await page.getByRole("combobox", { name: "Sesión original", exact: true }).isVisible(),
    false
  );
  await page.locator(".plan-exceptions > summary").click();
  await page
    .getByRole("combobox", { name: "Sesión original", exact: true })
    .selectOption(mission.id + "|first");
  await button("Omitir solo esta sesión").click();
  await page.waitForFunction(
    ({ id, date }) =>
      globalThis
        .readQuestSmoke("backlog-quest:data:v5")
        .scheduleOverrides.some(
          o => o.missionId === id && o.date === date && o.action === "skip" && o.slotId === "first"
        ),
    { id: mission.id, date: today }
  );
  assert.deepEqual((await state()).scheduleRules, ruleBefore);
  assert.ok(
    (
      await page
        .getByRole("combobox", { name: "Sesión original", exact: true })
        .locator("option")
        .allTextContents()
    ).some(text => text.includes("Noche"))
  );
  await button("Quitar excepción").click();
  await page.waitForFunction(
    count => globalThis.readQuestSmoke("backlog-quest:data:v5").scheduleOverrides.length === count,
    overridesBefore.length
  );
  assert.deepEqual((await state()).scheduleOverrides, overridesBefore);
  await page
    .getByRole("combobox", { name: "Sesión original", exact: true })
    .selectOption(mission.id + "|first");
  await page.getByRole("combobox", { name: "Franja puntual", exact: true }).selectOption("second");
  await button("Cambiar solo esta sesión").click();
  await page.getByText("Esa fecha y franja ya están ocupadas.", { exact: true }).waitFor();
  await page
    .getByRole("combobox", { name: "Franja puntual", exact: true })
    .selectOption("flexible");
  await page.getByLabel("Minutos mínimos").fill("45");
  await page.getByLabel("Minutos máximos").fill("75");
  await button("Cambiar solo esta sesión").click();
  await page.waitForFunction(
    count => globalThis.readQuestSmoke("backlog-quest:data:v5").scheduleOverrides.length === count,
    overridesBefore.length + 2
  );
  assert.deepEqual((await state()).scheduleRules, ruleBefore);
  const downloadPromise = page.waitForEvent("download");
  await button("Exportar calendario ICS").click();
  const download = await downloadPromise;
  const text = await fs.readFile(await download.path(), "utf8");
  assert.ok(text.includes("DTSTART;VALUE=DATE:" + today.replaceAll("-", "")));
  assert.ok(text.includes("45–75 min"));
  assert.ok(!text.includes("TZID="));
  await page.screenshot({ path: "artifacts/v3/phase5-plan.png", animations: "disabled" });
  await button("Siguiente").click();
  await button("Hoy").click();
  assert.equal(await page.locator(".plan-calendar-grid button[aria-pressed=true]").count(), 1);
  await page.locator(".plan-exceptions > summary").click();
  await page.getByRole("heading", { name: "Excepciones del día" }).waitFor();
  await page.getByText(/Carga estimada del mes/).waitFor();
  assert.deepEqual(errors, []);
  // Real touch events in emulated mobile Chromium, not only synthetic click handlers.
  const mobile = await browser.newContext({
    viewport: { width: 390, height: 1000 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
  });
  const mp = await mobile.newPage();
  await installSpaceReader(mp);
  const mobileSeed = structuredClone(seed);
  mobileSeed.queue = mobileSeed.queue.slice(0, 4);
  mobileSeed.games = mobileSeed.games.filter(g => mobileSeed.queue.some(i => i.gameId === g.id));
  mobileSeed.games.forEach(g => {
    g.title = g.id.slice(-2);
    g.notes = "";
  });
  mobileSeed.queue.forEach(i => {
    i.reason = "";
    i.state = "queued";
    i.pinned = false;
    i.pinnedPosition = null;
  });
  mobileSeed.games.forEach(game => {
    game.playthroughs = [];
  });
  mobileSeed.missions = [];
  mobileSeed.scheduleRules = [];
  mobileSeed.scheduleOverrides = [];
  await install(mp, mobileSeed);
  await mp.goto(base);
  await switchMode(mp, "Manual");
  const handles = mp.locator("[data-queue-position]");
  await handles.nth(0).scrollIntoViewIfNeeded();
  await handles.nth(1).scrollIntoViewIfNeeded();
  const first = await handles.nth(0).boundingBox(),
    second = await handles.nth(1).boundingBox();
  assert.ok(first && second);
  const cdp = await mobile.newCDPSession(mp);
  const point = box => ({
    x: Math.round(box.x + box.width / 2),
    y: Math.round(box.y + box.height / 2),
  });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [point(first)] });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [point(second)] });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await mp.waitForFunction(
    id =>
      globalThis.readQuestSmoke("backlog-quest:data:v5").queue.find(i => i.gameId === id)
        .position === 2,
    mobileSeed.queue[0].gameId
  );
  await mp.screenshot({ path: "artifacts/v3/phase5-touch.png", animations: "disabled" });
  await mobile.close();
  // Isolate the priority interaction from the preceding CDP drag gesture.
  const deviceMobile = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
  });
  const devicePage = await deviceMobile.newPage();
  await installSpaceReader(devicePage);
  await install(devicePage, {
    ...seed,
    preferences: { ...seed.preferences, activeView: "platforms" },
  });
  await devicePage.goto(base);
  const mobileDevice = seed.platforms[0];
  const mobileDeviceCard = devicePage.locator(".platform-card").filter({
    has: devicePage.getByRole("button", { name: "Editar " + mobileDevice.name, exact: true }),
  });
  const devicePriorityTrigger = mobileDeviceCard.getByRole("button", {
    name: /^Cambiar prioridad de uso/,
  });
  await devicePriorityTrigger.scrollIntoViewIfNeeded();
  const hitTarget = await devicePriorityTrigger.boundingBox();
  assert.ok(hitTarget && hitTarget.height >= 44 && hitTarget.width >= 44);
  await devicePriorityTrigger.tap();
  await mobileDeviceCard.getByRole("menuitemradio", { name: "Baja", exact: true }).tap();
  await devicePage.waitForFunction(
    id =>
      globalThis.readQuestSmoke("backlog-quest:data:v5").platforms.find(item => item.id === id)
        .priority === "Baja",
    mobileDevice.id
  );
  await devicePage.screenshot({
    path: "artifacts/v3/phase5-device-priority.png",
    animations: "disabled",
  });
  await deviceMobile.close();
  const reduced = await browser.newContext({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  const reducedPage = await reduced.newPage();
  await installSpaceReader(reducedPage);
  await install(reducedPage, mobileSeed);
  await reducedPage.addInitScript(() => {
    const animate = globalThis.Element.prototype.animate;
    globalThis.Element.prototype.animate = function (frames, options) {
      if (this.matches("[data-reorder-id]")) this.dataset.reorderAnimated = "true";
      return animate.call(this, frames, options);
    };
  });
  await reducedPage.goto(base);
  await switchMode(reducedPage, "Manual");
  await reducedPage.locator(".queue-row").first().getByRole("button", { name: "Bajar" }).click();
  await reducedPage.waitForFunction(
    id =>
      globalThis.readQuestSmoke("backlog-quest:data:v5").queue.find(i => i.gameId === id)
        .position === 2,
    mobileSeed.queue[0].gameId
  );
  assert.equal(await reducedPage.locator("[data-reorder-animated]").count(), 0);
  await reduced.close();
  for (const width of [360, 384, 412, 1280]) {
    const planMobile = await browser.newContext({
      viewport: { width, height: 780 },
      isMobile: width < 760,
      hasTouch: width < 760,
      deviceScaleFactor: 1,
    });
    const planPage = await planMobile.newPage();
    await installSpaceReader(planPage);
    await install(planPage, {
      ...seed,
      preferences: { ...seed.preferences, activeView: "schedule" },
    });
    await planPage.goto(base);
    const toolbar = planPage.locator(".plan-toolbar");
    await toolbar.waitFor();
    const calendar = planPage.locator(".plan-calendar-grid");
    const calendarBox = await calendar.boundingBox();
    assert.ok(calendarBox && calendarBox.y < 420, "El calendario debe ser el contenido principal");
    assert.equal(await planPage.locator(".plan-mode, .plan-mission-manager").count(), 0);
    assert.equal(await planPage.locator(".plan-exceptions").getAttribute("open"), null);
    const todayButton = planPage.locator(".topbar-actions").getByRole("button", { name: "Hoy" });
    const currentDay = calendar.locator("button[aria-current=date]");
    assert.equal(await currentDay.getAttribute("aria-pressed"), "true");
    await planPage.locator(".plan-exceptions > summary").click();
    await planPage.getByRole("heading", { name: "Excepciones del día" }).waitFor();
    await planPage.locator(".plan-exceptions > summary").click();
    await planPage.getByRole("button", { name: "Siguiente", exact: true }).click();
    assert.equal(await currentDay.count(), 0);
    await todayButton.click();
    assert.equal(await currentDay.getAttribute("aria-pressed"), "true");
    assert.equal(
      await planPage.getByRole("button", { name: "Anterior", exact: true }).isDisabled(),
      true
    );
    assert.ok(
      await planPage.evaluate(
        () => globalThis.document.documentElement.scrollWidth <= globalThis.innerWidth + 1
      ),
      "Plan no debe desbordar en " + width
    );
    await planPage.screenshot({
      path: `artifacts/v3/plan-calendar-${width}.png`,
      animations: "disabled",
    });
    await planMobile.close();
  }
  console.log(
    "Fase 5: filtros, simulación, pesos, grupos, teclado, toque, recursos, calendario y exportación aprobados."
  );
} catch (error) {
  await page.screenshot({ path: "artifacts/v3/phase5-failure.png", animations: "disabled" });
  throw error;
} finally {
  await browser.close();
}
