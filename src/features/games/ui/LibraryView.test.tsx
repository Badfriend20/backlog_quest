import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { createBacklogFixture } from "../../../shared/testing/backlogFixture";
import { LibraryView } from "./LibraryView";

describe("LibraryView", () => {
  it("pagina una colección de 150 registros y no expone los privados", () => {
    const data = createBacklogFixture();
    const sample = data.games[1];
    data.games = Array.from({ length: 150 }, (_, i) => ({
      ...sample,
      id: "G" + i,
      title: "Registro " + i,
      private: i === 0,
      archived: i === 1,
      copies: [],
      contents: [],
    }));
    const markup = renderToStaticMarkup(
      <LibraryView
        data={data}
        layout="grid"
        selectionRequest={0}
        onSelectGame={vi.fn()}
        onCreateGame={vi.fn()}
        onActivate={vi.fn()}
        onChangePriority={vi.fn()}
      />
    );
    expect(markup).toContain("148 resultados");
    expect(markup).not.toContain("Colecciones inteligentes");
    expect(markup).not.toContain("Edición múltiple");
    expect(markup).toContain("Página 1 de 3");
    expect(markup.match(/aria-label="Abrir Registro /g)).toHaveLength(60);
    expect(markup).not.toContain('aria-label="Abrir Registro 0"');
    expect(markup).not.toContain('aria-label="Abrir Registro 1"');
  });
  it("separa prioridad, apertura de contenido y activación en controles independientes", () => {
    const data = createBacklogFixture();
    const game = data.games[1];
    const markup = renderToStaticMarkup(
      <LibraryView
        data={data}
        layout="grid"
        selectionRequest={0}
        onSelectGame={vi.fn()}
        onCreateGame={vi.fn()}
        onActivate={vi.fn()}
        onChangePriority={vi.fn()}
      />
    );
    const openButton = markup.match(
      new RegExp(`<button[^>]*aria-label="Abrir ${game.title}"[^>]*>([\\s\\S]*?)</button>`)
    )?.[1];

    expect(markup).toContain(`aria-label="Cambiar prioridad. Actual: ${game.priority}"`);
    expect(openButton).toBeDefined();
    expect(openButton).not.toContain("Cambiar prioridad");
    expect(markup).toContain("Gestionar recorridos");
  });
});
