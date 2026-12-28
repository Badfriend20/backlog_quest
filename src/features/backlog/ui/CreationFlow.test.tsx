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
const storageError = "No hay espacio disponible";
let failWrite: boolean;
let storage: BacklogStorage;

function mount(profile: "gaming" | "reading" = "gaming", workspaces = false, fixture?: QuestData) {
  const data = fixture ?? decodeSpaceDocument(structuredClone(rawBacklog));
  data.preferences.vocabularyProfile = profile;
  data.preferences.activeView = fixture ? "dashboard" : "library";
  if (!fixture) {
    data.catalogs.platforms = [];
    data.catalogs.ownership = [];
    data.platforms = [];
  }
  if (workspaces) {
    const fixture = createBacklogFixture();
    data.platforms = fixture.platforms;
    data.catalogs = fixture.catalogs;
  }
  saved = data;
  storage = {
    load: () => structuredClone(saved),
    save: data => {
      if (failWrite) throw new Error(storageError);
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
  it("libera y vuelve a fijar el puesto desde el mismo control de Lista, con Deshacer", () => {
    const data = createBacklogFixture();
    const game = data.games[1];
    const item = data.queue[1];
    item.pinned = true;
    item.pinnedPosition = item.position;
    window.sessionStorage.clear();
    mount("gaming", false, data);
    click("Ver lista", container);
    click("Organizar selección", container);
    click("Revisar lista");
    const row = () => container.querySelector(`[data-reorder-id="${game.id}"]`)!;
    const label = `Administrar posición manual de ${game.title}. Actual: 2`;
    const fixedLabel = `${label}, fija`;
    expect(button("Subir", row()).disabled).toBe(true);
    expect(row().textContent).toContain("FIJO · 2");
    click(fixedLabel, row());
    failWrite = true;
    click("Liberar posición");
    expect(dialog().textContent).toContain(storageError);
    expect(saved.queue[1].pinned).toBe(true);
    failWrite = false;
    click("Liberar posición");
    expect(saved.queue[1]).toMatchObject({ position: 2, pinned: false, pinnedPosition: null });
    expect(button("Subir", row()).disabled).toBe(false);
    click("Deshacer", container);
    expect(saved.queue[1]).toMatchObject({ position: 2, pinned: true, pinnedPosition: 2 });
    click(fixedLabel, row());
    click("Liberar posición");
    click(label, row());
    click("Fijar posición");
    expect(saved.queue[1]).toMatchObject({ position: 2, pinned: true, pinnedPosition: 2 });
    expect(saved.games[1].priority).toBe(game.priority);
    expect(saved.missions).toEqual(data.missions);
    expect(row().textContent).toContain("FIJO · 2");
  });

  it("cambia la prioridad de uso desde Dispositivos, permite deshacer e informa fallos", () => {
    const data = createBacklogFixture();
    data.catalogs.priorities = ["Alta", "Media", "Baja"].map(label => ({
      id: label,
      label,
      description: label,
    }));
    const device = data.platforms[0];
    const trigger = "Cambiar prioridad de uso. Actual: Alta";
    window.sessionStorage.clear();
    mount("gaming", false, data);
    click("Dispositivos", container);
    const card = () =>
      [...container.querySelectorAll(".platform-card")].find(
        item => item.querySelector(".platform-card-title")?.textContent === device.name
      )!;
    const before = structuredClone(saved);
    click(trigger, card());
    click("Baja", card());
    expect(saved.platforms[0]).toEqual({ ...device, priority: "Baja" });
    expect(saved.games).toEqual(before.games);
    expect(saved.queue).toEqual(before.queue);
    expect(saved.missions).toEqual(before.missions);
    click("Deshacer", container);
    expect(saved.platforms[0].priority).toBe("Alta");
    failWrite = true;
    click(trigger, card());
    click("Media", card());
    expect(button(trigger, card())).toBeDefined();
    expect(saved.platforms[0].priority).toBe("Alta");
    expect(container.textContent).toContain(storageError);
    failWrite = false;
  });

  it("edita prioridad desde Próximos y Lista y activa con la copia sugerida", () => {
    const data = createBacklogFixture();
    const game = data.games[1];
    const item = data.queue[1];
    game.copies.push({
      ...game.copies[0],
      id: "preferred-copy",
      platformId: "platform-steam",
      library: "Steam",
      deviceIds: ["device-primary"],
      device: "Equipo principal",
    });
    item.preferredCopyId = "preferred-copy";
    item.preferredDeviceId = "device-primary";
    item.preferredDevice = "Equipo principal";
    data.catalogs.priorities = ["S", "Alta", "Media", "Baja"].map(label => ({
      id: label,
      label,
      description: label,
    }));
    mount("gaming", false, data);
    const row = () => container.querySelector(`li[data-reorder-id="${game.id}"]`)!;
    expect(row().textContent).toContain("Equipo secundario");
    click("Cambiar prioridad. Actual: Media", row());
    click("S", row());
    expect(saved.games.find(g => g.id === game.id)?.priority).toBe("S");
    click("Ver lista", container);
    click("Cambiar prioridad. Actual: S", row());
    click("Alta", row());
    expect(saved.games.find(g => g.id === game.id)?.priority).toBe("Alta");
    click("Activar", row());
    expect(dialog().querySelector<HTMLSelectElement>("#mission-copy")?.value).toBe("copy-2");
    expect(dialog().querySelector<HTMLSelectElement>("#mission-device")?.value).toBe(
      "device-secondary"
    );
    expect(saved.queue.find(q => q.gameId === game.id)?.preferredDeviceId).toBe("device-primary");
    expect(saved.missions).toHaveLength(1);
  });

  it("reorganiza prioridades y dispositivos desde Lista sin modificar el orden", () => {
    const data = createBacklogFixture();
    const game = data.games[1];
    const deviceId = data.platforms[0].id;
    const copyId = game.copies[0].id;
    const positions = data.queue.map(item => item.position);
    data.catalogs.priorities = ["Alta", "Media", "Baja"].map(label => ({
      id: label,
      label,
      description: label,
    }));
    window.sessionStorage.clear();
    mount("gaming", false, data);
    click("Ver lista", container);
    const deviceButton = `Administrar dispositivo de ${game.title}`;
    const saveAssignment = "Guardar asignación";
    const assignmentLabel = "Dispositivo para la próxima partida";
    const row = () => container.querySelector(`[data-reorder-id="${game.id}"]`)!;
    click(deviceButton, row());
    selectValue(assignmentLabel, deviceId);
    selectValue("Copia", copyId);
    expect(button(saveAssignment).disabled).toBe(true);
    act(() => dialog().querySelector<HTMLInputElement>('input[type="checkbox"]')!.click());
    click(saveAssignment);
    expect(saved.queue[1]).toMatchObject({ deviceFixed: true, preferredDeviceId: deviceId });
    expect(saved.games[1].copies[0].deviceIds).toContain(deviceId);
    expect(row().textContent).toContain("Asignado · Equipo principal");
    expect(saved.missions).toEqual(data.missions);
    click("Activar", row());
    expect(dialog().querySelector<HTMLSelectElement>("#mission-device")?.value).toBe(deviceId);
    click("Cancelar");
    click("Organizar selección", container);
    selectValue("Orden de revisión", "title");
    selectValue("Asignación", deviceId);
    click("Revisar lista");
    expect(container.querySelectorAll(".full-queue .queue-row")).toHaveLength(1);
    click("Organizar selección", container);
    click("Prioridad");
    click("Seleccionar resultados");
    selectValue("Nueva prioridad", "Baja");
    click("Aplicar prioridad (1)");
    expect(saved.games[1].priority).toBe("Baja");
    expect(saved.games[0].priority).toBe("Alta");
    click("Dispositivo");
    click("Seleccionar resultados");
    selectValue("Dispositivo para la selección", "@auto");
    click("Aplicar asignación (1)");
    expect(saved.queue[1].deviceFixed).toBeUndefined();
    expect(saved.queue.map(item => item.position)).toEqual(positions);
    expect(saved.missions).toEqual(data.missions);
  });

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
    expect(dialog().textContent).not.toContain("Pulsa «Listo»");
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
    expect(dialog().textContent).toContain(storageError);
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

describe("corrección de dispositivo desde una partida activa", () => {
  const editMission = "Editar misión";
  const deviceField = "Dispositivo (opcional)";
  const saveChanges = "Guardar cambios";
  function deviceFixture(restricted = false) {
    const data = createBacklogFixture();
    const active = data.games[0];
    const first = data.platforms[0];
    const second = data.platforms[1];
    first.name = "Windows de prueba";
    second.name = "Bazzite de prueba";
    const other = { ...data.games[1].copies[0], id: "other-copy" };
    active.copies.push(other);
    if (restricted) data.catalogs.platforms[0].compatibleResourceIds = [first.id];
    return decodeSpaceDocument(encodeSpaceDocument(data));
  }
  it("explica el bloqueo, propone una copia compatible y corrige sin inventar historial", () => {
    const data = deviceFixture(true);
    const active = data.games[0];
    const id = data.missions[0].id;
    const resourceId = data.platforms[1].id;
    const originalAgenda = active.playthroughs[0].execution?.agenda;
    mount("gaming", false, data);
    click(editMission, container);
    selectValue(deviceField, resourceId);
    expect(button(saveChanges).disabled).toBe(true);
    expect(dialog().querySelector("output.execution-blockers")?.textContent).toContain(
      "Resuelve la relación"
    );
    expect(dialog().textContent).toContain("Bazzite de prueba no está habilitado");
    expect(dialog().textContent).not.toContain("Vincular a Steam");
    click("Usar Epic Games · Propio");
    expect(button(saveChanges).disabled).toBe(false);
    click(saveChanges);
    const refreshed = saved.games[0].playthroughs.find(play => play.id === id)?.execution;
    expect(refreshed?.context).toEqual({ accessId: "other-copy", resourceId });
    expect(refreshed?.previousContexts).toEqual([]);
    expect(refreshed?.agenda).toEqual(originalAgenda);
    expect(saved.missions[0]).toMatchObject({
      id,
      activeDeviceId: resourceId,
      copyId: "other-copy",
    });
    expect(saved.games[0].copies[0].deviceIds).toEqual(active.copies[0].deviceIds);
  });
  it("permite vincular el dispositivo a la copia actual como parte de un único guardado", () => {
    const data = deviceFixture();
    const active = data.games[0];
    const id = data.missions[0].id;
    const resourceId = data.platforms[1].id;
    mount("gaming", false, data);
    click(editMission, container);
    selectValue(deviceField, resourceId);
    click("Vincular a Steam");
    expect(button(saveChanges).disabled).toBe(false);
    expect(saved.games[0].copies[0].deviceIds).toEqual(active.copies[0].deviceIds);
    click("Cancelar");
    expect(saved.games[0].copies[0].deviceIds).toEqual(active.copies[0].deviceIds);
    click(editMission, container);
    selectValue(deviceField, resourceId);
    click("Vincular a Steam");
    click(saveChanges);
    expect(saved.games[0].copies[0].deviceIds).toContain(resourceId);
    expect(saved.missions[0]).toMatchObject({
      id,
      activeDeviceId: resourceId,
      copyId: active.copies[0].id,
    });
    expect(
      saved.games[0].playthroughs.find(play => play.id === id)?.execution?.previousContexts
    ).toEqual([]);
  });
  it("explica cuándo hace falta confirmar continuidad si se registra un cambio real de acceso", () => {
    const data = deviceFixture();
    const previous = data.games[0].playthroughs[0].execution?.context;
    mount("gaming", false, data);
    click(editMission, container);
    selectValue(deviceField, data.platforms[1].id);
    click("Usar Epic Games · Propio");
    selectValue("Tipo de modificación", "transfer");
    expect(button(saveChanges).disabled).toBe(true);
    expect(dialog().querySelector("output.execution-blockers")?.textContent).toContain(
      "Confirma que se conserva"
    );
    const checkbox = [...dialog().querySelectorAll("label")]
      .find(label => label.textContent?.includes("Confirmo que conservo"))
      ?.querySelector("input");
    expect(checkbox).toBeTruthy();
    act(() => checkbox!.click());
    expect(button(saveChanges).disabled).toBe(false);
    click(saveChanges);
    expect(saved.games[0].playthroughs[0].execution?.previousContexts[0].context).toEqual(previous);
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
