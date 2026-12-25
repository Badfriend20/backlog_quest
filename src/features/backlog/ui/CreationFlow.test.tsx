// @vitest-environment happy-dom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BacklogQuestApp } from "./BacklogQuestApp";
import {
  decodeSpaceDocument,
  encodeSpaceDocument,
  serializeSpaceDocument,
} from "../infrastructure/spaceDocument";
import type { BacklogStorage } from "../application/ports";
import type { QuestData } from "../../../shared/kernel/quest";
import { describeWorkspace } from "../../../shared/kernel/workspaces";
import { createIndependentWorkspace } from "../../../shared/kernel/workspaceCreation";
import { createBacklogFixture } from "../../../shared/testing/backlogFixture";
import rawBacklog from "../../../data/backlog.json";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
const title = "Juego de prueba";
const steam = "Steam";
const ally = "ROG Ally";
const content = "Expansión";
const saveDirect = "Guardar y cerrar";
const plusCopy = "+ Agregar copia";
const plusContent = "+ Agregar contenido";
const manageJourneys = "Gestionar partidas";
let root: Root;
let container: HTMLDivElement;
let saved: QuestData;
let failWrite: boolean;
let storage: BacklogStorage;

function mount(profile: "gaming" | "reading" = "gaming", workspaces = false) {
  const data = decodeSpaceDocument(structuredClone(rawBacklog));
  data.preferences.vocabularyProfile = profile;
  data.preferences.activeView = "library";
  data.catalogs.platforms = [];
  data.catalogs.ownership = [];
  data.platforms = [];
  if (workspaces) {
    const fixture = createBacklogFixture();
    data.platforms = fixture.platforms;
    data.catalogs = fixture.catalogs;
  }
  saved = data;
  storage = {
    load: () => structuredClone(saved),
    save: data => {
      if (failWrite) throw new Error("No hay espacio disponible");
      saved = decodeSpaceDocument(JSON.parse(serializeSpaceDocument(data)));
    },
    clear: vi.fn(),
    loadDemoSnapshot: () => null,
    saveDemoSnapshot: vi.fn(),
    clearDemoSnapshot: vi.fn(),
    parse: text => decodeSpaceDocument(JSON.parse(text)),
    export: vi.fn(),
  };
  if (workspaces) {
    const principal = { id: "default", name: "Principal" };
    Object.assign(storage, {
      workspaces: () => [principal],
      activeWorkspace: () => principal.id,
      workspaceSource: (_id: string, current: QuestData) => describeWorkspace(principal, current),
      createWorkspace: vi.fn((options, current) => {
        saved = createIndependentWorkspace(decodeSpaceDocument(rawBacklog), current, options);
      }),
      duplicateWorkspace: vi.fn(),
    });
  }
  act(() => root.render(<BacklogQuestApp initialData={data} storage={storage} />));
}
function dialog() {
  const element = container.querySelector("dialog[open]");
  if (!element) throw new Error("No hay diálogo");
  return element;
}
function button(label: string, parent: ParentNode = dialog()) {
  const element = [...parent.querySelectorAll("button")].find(
    button => button.textContent?.trim() === label || button.getAttribute("aria-label") === label
  );
  if (!element) throw new Error(`No existe botón ${label}`);
  return element;
}
function click(label: string, parent?: ParentNode) {
  act(() => button(label, parent).click());
}
function input(label: string, value: string, parent: ParentNode = dialog()) {
  const element = [...parent.querySelectorAll("label")]
    .find(item => item.textContent?.trim() === label)
    ?.querySelector("input, textarea");
  if (!(element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement))
    throw new Error(`No existe campo ${label}`);
  const prototype =
    element instanceof HTMLInputElement
      ? HTMLInputElement.prototype
      : HTMLTextAreaElement.prototype;
  act(() => {
    Object.getOwnPropertyDescriptor(prototype, "value")?.set?.call(element, value);
    element.dispatchEvent(new Event("input", { bubbles: true }));
    element.dispatchEvent(new Event("change", { bubbles: true }));
  });
}
function selectValue(label: string, value: string) {
  const element = [...dialog().querySelectorAll("label")]
    .find(item => item.querySelector("span")?.textContent === label)
    ?.querySelector("select");
  if (!element) throw new Error(`No existe selector ${label}`);
  act(() => {
    element.value = value;
    element.dispatchEvent(new Event("change", { bubbles: true }));
  });
}
function createOption(buttonName: string, field: string, value: string) {
  click(buttonName);
  input(field, value);
  click("Agregar");
}
function openNew() {
  click("+ Juego", container);
  input("Nombre", title);
}
function fillAccess() {
  createOption("+ Crear plataforma", "Nombre · plataforma", steam);
  createOption("+ Crear propiedad", "Nombre · propiedad", "Propio");
  createOption("+ Crear y vincular dispositivo", "Nombre · dispositivo", ally);
}
function openDetail() {
  act(() => container.querySelector<HTMLButtonElement>(`[aria-label="Abrir ${title}"]`)!.click());
}
beforeEach(() => {
  window.history.replaceState({}, "");
  vi.stubGlobal(
    "confirm",
    vi.fn(() => true)
  );
  failWrite = false;
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});
afterEach(async () => {
  act(() => root.unmount());
  container.remove();
  await act(async () => {
    await new Promise(resolve => setTimeout(resolve, 5));
  });
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
describe("creación interactiva", () => {
  it("crea por nombre y añade una copia y contenido directamente desde el detalle", () => {
    mount();
    openNew();
    click("Crear");
    expect(saved.games[0]).toMatchObject({ title, copies: [], contents: [], playthroughs: [] });
    openDetail();
    click(plusCopy, container);
    fillAccess();
    expect(saved.platforms).toEqual([]);
    click(saveDirect);
    expect(saved.games[0].copies[0]).toMatchObject({
      library: steam,
      device: ally,
      ownership: "Propio",
    });
    click(plusContent, container);
    input("Nombre · contenido", content);
    click(saveDirect);
    expect(saved.games[0].contents[0].title).toBe(content);
    const restored = storage.load(saved);
    expect(
      decodeSpaceDocument(JSON.parse(JSON.stringify(encodeSpaceDocument(restored)))).games[0].copies
    ).toHaveLength(1);
    expect(saved.missions).toEqual([]);
  });
  it("agrega accesos diferentes a un título existente y deshace catálogo y relación juntos", () => {
    mount();
    openNew();
    click("Crear");
    openDetail();
    click(plusCopy, container);
    fillAccess();
    click(saveDirect);
    click(plusCopy, container);
    createOption("+ Crear plataforma", "Nombre · plataforma", "Nintendo");
    createOption("+ Crear y vincular dispositivo", "Nombre · dispositivo", "Switch");
    click(saveDirect);
    expect(saved.games).toHaveLength(1);
    expect(saved.games[0].copies.map(copy => copy.library)).toEqual(["Nintendo", steam]);
    expect(saved.platforms.map(resource => resource.name)).toContain("Switch");
    click("Deshacer", container);
    expect(saved.games[0].copies).toHaveLength(1);
    expect(saved.platforms.map(resource => resource.name)).toEqual([ally]);
    expect(saved.catalogs.platforms.map(channel => channel.name)).toEqual([steam]);
  });
  it("agrega una configuración rápida existente sin abrir otra edición", () => {
    mount();
    openNew();
    click(plusCopy);
    fillAccess();
    click("Listo");
    click("Crear");
    click("+ Juego", container);
    input("Nombre", "Segundo juego");
    click("Copias (0)");
    click("+ Steam Propio");
    expect(dialog().textContent).not.toContain("Confirma o descarta la relación");
    click("Crear");
    expect(saved.games[1].copies[0]).toMatchObject({ library: steam, device: ally });
    expect(saved.platforms).toHaveLength(1);
  });
  it("conserva el nombre al volver de una alta y descarta relaciones y catálogos al cancelar", () => {
    mount();
    openNew();
    click(plusCopy);
    fillAccess();
    click("Listo");
    click("General");
    expect(dialog().querySelector<HTMLInputElement>("input")?.value).toBe(title);
    expect(saved.games).toEqual([]);
    expect(saved.platforms).toEqual([]);
    click("Cancelar");
    expect(saved.games).toEqual([]);
    expect(saved.catalogs.platforms).toEqual([]);
    expect(saved.catalogs.ownership).toEqual([]);
  });
  it("descarta únicamente el hijo y permite seguir editando el padre", () => {
    mount();
    openNew();
    click(plusCopy);
    fillAccess();
    click("Descartar");
    click("General");
    click("Crear");
    expect(saved.games[0].copies).toEqual([]);
    expect(saved.platforms).toEqual([]);
  });
  it("conserva el borrador si falla el almacenamiento, y permite reintentar", () => {
    mount();
    openNew();
    failWrite = true;
    click("Crear");
    expect(dialog().textContent).toContain("No hay espacio disponible");
    expect(saved.games).toEqual([]);
    failWrite = false;
    click("Crear");
    expect(saved.games[0].title).toBe(title);
  });
  it("usa vocabulario de lectura y registra un libro sin inventar dispositivo", () => {
    mount("reading");
    click("+ Libro", container);
    input("Nombre", "Libro físico");
    click("+ Agregar edición");
    createOption("+ Crear formato", "Nombre · formato", "Papel");
    click("Listo");
    click("Crear");
    expect(saved.games[0]).toMatchObject({
      title: "Libro físico",
      type: "Libro",
      contents: [],
      copies: [{ library: "Papel", deviceIds: [] }],
    });
    expect(saved.platforms).toEqual([]);
  });
  it("inicia desde el detalle sin ninguna relación y registra otra partida pasada", () => {
    mount();
    openNew();
    click("Crear");
    openDetail();
    click(manageJourneys, container);
    expect(dialog().textContent).toContain("Actividad completa");
    click("Iniciar");
    const first = saved.games[0].playthroughs[0];
    expect(first.execution?.state).toBe("active");
    expect(saved.missions[0].playthroughId).toBe(first.id);
    click(manageJourneys, container);
    selectValue("¿Qué quieres hacer?", "past");
    click("Registrar");
    expect(saved.games[0].playthroughs).toHaveLength(2);
    expect(saved.missions).toHaveLength(1);
    expect(saved.games[0].playthroughs.find(item => item.id === first.id)?.execution?.state).toBe(
      "active"
    );
  });
  it("planifica una partida sin fecha de inicio y continúa explícitamente la misma", () => {
    mount();
    openNew();
    click("Crear");
    openDetail();
    click(manageJourneys, container);
    selectValue("¿Qué quieres hacer?", "plan");
    click("Planificar");
    const planned = saved.games[0].playthroughs[0];
    expect(planned.execution?.state).toBe("planned");
    expect(planned.startedAt).toBeNull();
    click(manageJourneys, container);
    selectValue("¿Qué quieres hacer?", "continue");
    selectValue("Partida a continuar", planned.id);
    click("Continuar");
    expect(saved.games[0].playthroughs).toHaveLength(1);
    expect(saved.games[0].playthroughs[0].id).toBe(planned.id);
    expect(saved.games[0].playthroughs[0].execution?.state).toBe("active");
  });
});

describe("creación interactiva de espacios", () => {
  it("permite crear desde el encabezado, con perfil y un recurso elegido", () => {
    mount("gaming", true);
    const resource = saved.platforms[0];
    click("Administrar espacios · Principal", container);
    click("Nuevo espacio", container);
    expect(button("Crear y abrir espacio").disabled).toBe(true);
    input("Nombre del espacio", "Libros");
    selectValue("¿Qué quieres organizar?", "reading");
    const checkbox = [...dialog().querySelectorAll("label")]
      .find(label => label.textContent?.trim() === resource.name)
      ?.querySelector("input");
    expect(checkbox?.checked).toBe(false);
    act(() => checkbox?.click());
    click("Crear y abrir espacio");
    expect(storage.createWorkspace).toHaveBeenCalledTimes(1);
    expect(saved.meta.title).toBe("Libros");
    expect(saved.preferences.vocabularyProfile).toBe("reading");
    expect(saved.platforms.map(item => item.name)).toEqual([resource.name]);
    expect(saved.catalogs.platforms).toEqual([]);
    expect(saved.games).toEqual([]);
  });
  it("requiere una confirmación del alcance para duplicar y descarta altas canceladas", () => {
    mount("gaming", true);
    click("Administrar espacios · Principal", container);
    click("Nuevo espacio", container);
    input("Nombre del espacio", "No guardar");
    click("Cancelar");
    expect(storage.createWorkspace).not.toHaveBeenCalled();
    click("Duplicar espacio", container);
    expect(button("Duplicar espacio").disabled).toBe(true);
    const checkbox = dialog().querySelector<HTMLInputElement>("input[type=checkbox]")!;
    act(() => checkbox.click());
    click("Duplicar espacio");
    expect(storage.duplicateWorkspace).toHaveBeenCalledWith(
      "default",
      "Principal (copia)",
      expect.anything()
    );
  });
});
