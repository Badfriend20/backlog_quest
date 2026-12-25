import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { createBacklogFixture } from "../../../shared/testing/backlogFixture";
import { QueueView } from "./QueueView";

describe("QueueView", () => {
  it("combina prioridad editable con movimiento manual y posición fijada", () => {
    const data = createBacklogFixture();
    const game = data.games[1];
    data.queue[1] = { ...data.queue[1], pinned: true, pinnedPosition: 2 };

    const markup = renderToStaticMarkup(
      <QueueView
        mode="manual"
        data={data}
        onActivate={vi.fn()}
        onMove={vi.fn()}
        onMoveRecommendation={vi.fn()}
        onChangePriority={vi.fn()}
      />
    );

    expect(markup).toContain(`aria-label="Cambiar prioridad. Actual: ${game.priority}"`);
    expect(markup).toContain('aria-label="Subir"');
    expect(markup).toContain('aria-label="Bajar"');
    expect(markup).toContain('aria-label="Controles de orden"');
    expect(markup).toContain("FIJO · 2");
    expect(markup).toContain("Gestionar recorridos");
    expect(markup).not.toContain("rotation-list");
  });

  it("muestra solo las recomendaciones en modo sugerido", () => {
    const markup = renderToStaticMarkup(
      <QueueView
        mode="suggested"
        data={createBacklogFixture()}
        onActivate={vi.fn()}
        onMove={vi.fn()}
        onMoveRecommendation={vi.fn()}
        onChangePriority={vi.fn()}
      />
    );
    expect(markup).toContain("rotation-list");
    expect(markup).not.toContain("full-queue");
  });
});
