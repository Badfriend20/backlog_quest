/* Prototype-only interaction checks. Own synthetic HTML, no private files or network. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { URL } from "node:url";
import { test } from "node:test";
import { Window } from "happy-dom";

const html = readFileSync(new URL("index.html", import.meta.url), "utf8");

test("B2 prototype flows with synthetic data and DOM events", async t => {
  const w = new Window({
    url: "https://prototype.invalid/",
    settings: {
      enableJavaScriptEvaluation: true,
      suppressInsecureJavaScriptEnvironmentWarning: true,
    },
  });
  let confirm = true;
  w.confirm = () => confirm;
  const errors = [];
  w.addEventListener("error", ev => errors.push(ev.message));
  w.document.write(html);
  const q = selector => {
    const result = w.document.querySelector(selector);
    assert.ok(result, selector);
    return result;
  };
  const text = selector => q(selector).textContent;
  const click = (act, id) =>
    q('[data-act="' + act + '"]' + (id ? '[data-id="' + id + '"]' : "")).click();
  const actIn = (where, act, id) =>
    q(where + ' [data-act="' + act + '"]' + (id ? '[data-id="' + id + '"]' : "")).click();
  const value = (key, val) => {
    const el = q('#dialogBody [name="' + key + '"]');
    el.value = val;
    el.dispatchEvent(new w.Event(el.tagName === "SELECT" ? "change" : "input", { bubbles: true }));
  };
  const choose = (key, val) => {
    const el = q('#dialogBody input[name="' + key + '"][value="' + val + '"]');
    el.checked = true;
    el.dispatchEvent(new w.Event("change", { bubbles: true }));
  };
  const check = (key, checked = true) => {
    const el = q('#dialogBody [name="' + key + '"]');
    el.checked = checked;
    el.dispatchEvent(new w.Event("change", { bubbles: true }));
  };
  const save = () => actIn("#dialogFooter", "save");
  const close = () => q("#closeButton").click();
  const nav = id => actIn("#mobileNav", "nav-" + id);
  const switchTo = id => {
    click("spaces");
    actIn("#dialogBody", "switch-space", id);
  };
  try {
    await t.test("initial library cards, status separate from priority, intact navigation", () => {
      assert.equal(text("h1"), "Biblioteca");
      assert.equal(w.document.querySelectorAll(".card").length, 6);
      for (const card of w.document.querySelectorAll(".card")) {
        assert.equal(card.querySelectorAll("button").length, 2);
        assert.ok(card.querySelector("span.badge"));
        assert.equal(card.querySelector(".prio").type, "button");
      }
      assert.equal(w.document.querySelectorAll("#mobileNav button").length, 5);
    });
    await t.test("empty generic space, validation, capture only title, no fake relations", () => {
      switchTo("empty");
      assert.match(text("main"), /Tu biblioteca está vacía/);
      assert.equal(w.document.querySelectorAll("#mobileNav button").length, 4);
      click("create");
      save();
      assert.match(text("#dialogError"), /Escribe un nombre/);
      assert.equal(q("[name=title]").getAttribute("aria-invalid"), "true");
      value("title", "Organizar documentos");
      save();
      assert.equal(text("h1"), "Organizar documentos");
      assert.doesNotMatch(text("main"), /Accesos|Contenido|Dispositivo/);
      click("begin");
      assert.match(text("#dialogBody"), /Sin contexto registrado/);
      save();
      assert.match(text("main"), /En curso/);
      assert.equal(w.document.querySelectorAll('[data-act="run-detail"]').length, 2);
    });
    await t.test("empty new project profile; discard dirty draft without creating", () => {
      click("spaces");
      actIn("#dialogBody", "new-space");
      value("name", "Mi proyecto de prueba");
      value("profile", "projects");
      save();
      assert.match(text("main"), /Tu biblioteca está vacía/);
      click("create");
      value("title", "Borrador sin guardar");
      confirm = false;
      close();
      assert.ok(q("#dialog").open);
      confirm = true;
      close();
      assert.ok(!q("#dialog").open);
      assert.match(text("main"), /Tu biblioteca está vacía/);
    });
    await t.test("contextual access creation atomically, cancel draft and add part", () => {
      switchTo("gaming");
      click("detail", "a2");
      click("access", "a2");
      value("platform", "new");
      value("newPlatform", "Tienda ficticia descartada");
      close();
      click("access", "a2");
      assert.doesNotMatch(text("[name=platform]"), /Tienda ficticia descartada/);
      value("platform", "new");
      value("newPlatform", "Tienda ficticia");
      save();
      assert.match(text("main"), /Tienda ficticia/);
      click("part", "a2");
      value("name", "Expansión");
      save();
      assert.match(text("main"), /Expansión/);
    });
    await t.test(
      "incompatible context has reason; changing OS on same device keeps history",
      () => {
        nav("library");
        click("detail", "a1");
        click("run-detail", "x1");
        actIn("#dialogBody", "context", "x1");
        value("access", "ac2");
        value("env", "Bazzite");
        save();
        assert.match(text("#dialogError"), /Xbox App no tiene permiso/);
        assert.ok(q("#dialog").open);
        value("access", "ac1");
        save();
        click("run-detail", "x1");
        assert.match(text("#dialogBody"), /Portátil A · Bazzite/);
        assert.match(text("#dialogBody"), /Contextos anteriores/);
        assert.match(text("#dialogBody"), /Portátil A · Windows/);
        close();
      }
    );
    await t.test("explicit cross-access exception requires continuing same run or new one", () => {
      click("run-detail", "x1");
      actIn("#dialogBody", "context", "x1");
      value("access", "ac2");
      check("exception");
      assert.match(text("#compatibilityNote"), /Excepción confirmada/);
      save();
      assert.match(text("#dialogError"), /Conservaste|conservaste/);
      choose("continuity", "same");
      save();
      click("run-detail", "x1");
      actIn("#dialogBody", "finish", "x1");
      value("credit", "part");
      save();
      assert.match(text("main"), /Terminado/);
      nav("more");
      click("nav-history");
      assert.match(text("main"), /Nebulosa/);
    });
    await t.test("plan without context keeps identity when starting", () => {
      nav("library");
      click("detail", "a3");
      click("activity-menu", "a3");
      actIn("#dialogBody", "schedule", "a3");
      choose("contextMode", "none");
      save();
      nav("plan");
      const buttons = [...w.document.querySelectorAll('main [data-act="run-detail"]')];
      const planned = buttons.find(b => b.textContent === "Empezar");
      assert.ok(planned);
      const id = planned.dataset.id;
      planned.click();
      actIn("#dialogBody", "toggle-run", id);
      save();
      assert.match(text("main"), /En curso/);
      assert.ok(q('main [data-id="' + id + '"]'));
    });
    await t.test("review all, reprioritize selection, preserve manual order and pin", () => {
      nav("queue");
      const original = [...w.document.querySelectorAll("main .order")].map(x => x.dataset.id);
      click("order", "a1");
      value("position", "2");
      save();
      assert.match(text("#dialogError"), /Libera la fijación/);
      close();
      click("review");
      const selectAll = q("#selectAll");
      selectAll.checked = true;
      selectAll.dispatchEvent(new w.Event("change", { bubbles: true }));
      assert.match(text(".selectionbar"), /5 seleccionados/);
      click("batch-priority");
      choose("priority", "low");
      save();
      assert.equal(w.document.querySelectorAll("main .prio[data-level=low]").length, 5);
      click("review");
      assert.deepEqual(
        [...w.document.querySelectorAll("main .order")].map(x => x.dataset.id),
        original
      );
      assert.match(q("main .order").getAttribute("aria-label"), /fijada/);
      click("assignment", "a3");
      choose("mode", "fixed");
      value("resource", "r-b");
      value("env", "Bazzite");
      save();
      assert.match(text('[data-act="assignment"][data-id="a3"]'), /Portátil B · Bazzite/);
      assert.equal(q('main [data-act="priority"][data-id="a3"]').dataset.level, "low");
      assert.deepEqual(
        [...w.document.querySelectorAll("main .order")].map(x => x.dataset.id),
        original
      );
      click("assignment", "a3");
      value("resource", "r-old");
      value("env", "Bazzite");
      save();
    });
    await t.test(
      "resources priority, preview merge duplicate explicitly and preserve old snapshot",
      () => {
        nav("more");
        click("nav-resources");
        click("resource-priority", "r-b");
        choose("priority", "low");
        save();
        click("resource-impact", "r-old");
        choose("operation", "merge");
        value("target", "r-a");
        save();
        assert.match(text("#dialogError"), /mismo equipo físico/);
        check("same");
        save();
        assert.equal(
          w.document.querySelectorAll('[data-act="resource-impact"][data-id="r-old"]').length,
          0
        );
        nav("more");
        click("nav-history");
        assert.match(text("main"), /Portátil A · Bazzite/);
      }
    );
    await t.test(
      "impact 85 actual synthetic future references, transfer all without changing historical usage",
      () => {
        switchTo("batch");
        nav("more");
        click("nav-resources");
        click("resource-impact", "lot-old");
        assert.match(text("#dialogBody"), /Asignaciones futuras85/);
        assert.match(text("#dialogBody"), /Ejecuciones históricas1/);
        value("target", "lot-new");
        save();
        assert.match(text("#toastText"), /85 asignaciones reasignadas/);
        click("resource-impact", "lot-old");
        assert.match(text("#dialogBody"), /Asignaciones futuras0/);
        choose("operation", "retire");
        save();
        nav("more");
        click("nav-history");
        assert.match(text("main"), /Portátil anterior · Bazzite/);
        nav("queue");
        click("review");
        const el = q("#selectAll");
        el.checked = true;
        el.dispatchEvent(new w.Event("change", { bubbles: true }));
        assert.match(text(".selectionbar"), /85 seleccionados/);
        assert.equal(w.document.querySelectorAll("main .reviewrow").length, 12);
      }
    );
    await t.test("reading profile and appearance preserve data", () => {
      switchTo("reading");
      click("detail", "b1");
      assert.match(text("main"), /Lecturas/);
      assert.doesNotMatch(text("main"), /Dispositivo/);
      nav("more");
      click("theme");
      choose("theme", "light");
      check("large");
      save();
      assert.equal(w.document.documentElement.dataset.theme, "light");
      assert.equal(w.document.documentElement.dataset.large, "true");
      nav("library");
      assert.match(text("main"), /El jardín imaginario/);
    });
    assert.deepEqual(errors, []);
  } finally {
    await w.happyDOM.abort();
    await w.close();
  }
});

test("semantic contrast for both themes and responsive rule coverage", () => {
  const luminance = rgb =>
    rgb
      .map(x => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4))
      .reduce((sum, x, i) => sum + x * [0.2126, 0.7152, 0.0722][i], 0);
  const contrast = (a, b) => {
    const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
    return (high + 0.05) / (low + 0.05);
  };
  const sets = [
    html.match(/:root\s*\{([^}]+)\}/u)?.[1],
    html.match(/:root\[data-theme=["']?light["']?\]\s*\{([^}]+)\}/u)?.[1],
  ];
  for (const set of sets) {
    assert.ok(set);
    const rgb = h => h.match(/.{2}/gu).map(x => Number.parseInt(x, 16) / 255);
    const c = Object.fromEntries(
      set
        .split("\n")
        .map(line => line.trim().match(/^--([a-z-]+): #[0-9a-f]{6};$/iu))
        .filter(Boolean)
        .map(m => [m[1], rgb(m[0].slice(-7, -1))])
    );
    for (const [fg, bg, min] of [
      ["text", "canvas", 4.5],
      ["text", "surface", 4.5],
      ["muted", "canvas", 4.5],
      ["muted", "surface", 4.5],
      ["muted", "elevated", 4.5],
      ["on-primary", "primary", 4.5],
      ["accent", "surface", 4.5],
      ["accent", "elevated", 3],
      ["control-border", "canvas", 3],
      ["control-border", "surface", 3],
      ["control-border", "elevated", 3],
    ]) {
      assert.ok(contrast(c[fg], c[bg]) >= min, fg + " over " + bg);
    }
    for (const fg of ["success", "warning", "danger", "neutral", "accent"]) {
      const mixed = c.surface.map((x, i) => 0.9 * x + 0.1 * c[fg][i]);
      assert.ok(contrast(c[fg], mixed) >= 4.5, fg + " status");
    }
  }
  // Static assertions, not viewport rendering.
  for (const pattern of [
    /min-height:\s*44px/u,
    /@media\s*\(max-width:\s*760px\)/u,
    /@media\s*\(max-width:\s*1024px\)/u,
    /@media\s*\(max-width:\s*340px\)/u,
    /100dvh/u,
    /prefers-reduced-motion/u,
    /safe-area-inset-bottom/u,
  ])
    assert.match(html, pattern);
});
