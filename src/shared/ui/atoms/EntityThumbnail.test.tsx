// @vitest-environment happy-dom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { EntityThumbnail } from "./EntityThumbnail";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

describe("EntityThumbnail", () => {
  it("conserva el título sin imagen válida", () => {
    const markup = renderToStaticMarkup(
      <EntityThumbnail src="javascript:alert(1)" label="Actividad" />
    );
    expect(markup).toContain("Actividad");
    expect(markup).not.toContain("<img");
    expect(markup).toContain("<svg");
  });

  it("reserva dimensiones y usa carga diferida salvo petición explícita", () => {
    const src = "https://example.com/cover.png";
    const markup = renderToStaticMarkup(<EntityThumbnail src={src} size="tiny" />);
    expect(markup).toContain('width="32"');
    expect(markup).toContain('height="24"');
    expect(markup).toContain('loading="lazy"');
    expect(renderToStaticMarkup(<EntityThumbnail src={src} eager />)).toContain(
      'loading="eager"'
    );
  });

  it("muestra el icono al fallar y permite otra URL", () => {
    const container = document.createElement("div");
    const root = createRoot(container);
    act(() => root.render(<EntityThumbnail src="https://example.com/first.png" />));
    act(() => container.querySelector("img")?.dispatchEvent(new Event("error")));
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("svg")).not.toBeNull();
    act(() => root.render(<EntityThumbnail src="https://example.com/second.png" />));
    expect(container.querySelector("img")).not.toBeNull();
    act(() => root.unmount());
  });
});
