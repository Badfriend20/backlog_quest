import type { Appearance, Palette } from "./model";

export const midnightPalette: Required<Palette> = {
  background: "#13111d",
  container: "#13111d",
  sidebar: "#1d192a",
  panel: "#1d192a",
  panelAlt: "#272136",
  border: "#433b57",
  text: "#f5f0ff",
  muted: "#b9b0c8",
  primary: "#b48cf4",
  accent: "#7ce3f1",
  success: "#86e3a6",
  warning: "#f0d48a",
  danger: "#ffa0aa",
};
const hex = /^#[0-9a-f]{6}$/i;
const rgb = (color: string) => [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16) / 255);
export function luminance(color: string) {
  return rgb(color)
    .map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((n, v, i) => n + v * [0.2126, 0.7152, 0.0722][i], 0);
}
export function contrast(a: string, b: string) {
  const x = luminance(a),
    y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
const surfaces = ["background", "container", "sidebar", "panel", "panelAlt"] as const;
const foregrounds = ["text", "muted", "accent", "success", "warning", "danger"] as const;
export function resolvePalette(a?: Appearance): Required<Palette> {
  const preset = a?.savedThemes?.find(x => x.id === a.activeSavedThemeId);
  return { ...midnightPalette, ...preset?.colors, ...a?.customColors };
}
export function inspectPalette(p: Required<Palette>) {
  const errors: string[] = [];
  for (const [k, v] of Object.entries(p)) if (!hex.test(v)) errors.push(k + ": color inválido.");
  if (errors.length) return { errors, css: undefined };
  for (const fg of foregrounds) {
    const worst = surfaces
      .map(bg => ({ bg, ratio: contrast(p[fg], p[bg]) }))
      .sort((a, b) => a.ratio - b.ratio)[0];
    if (worst.ratio < 4.5)
      errors.push(fg + " sobre " + worst.bg + ": " + worst.ratio.toFixed(2) + ":1 (mínimo 4.5:1).");
  }
  const weakestPrimary = Math.min(...surfaces.map(bg => contrast(p.primary, p[bg])));
  if (weakestPrimary < 3)
    errors.push("primary: el botón debe distinguirse del fondo (mínimo 3:1).");
  const onPrimary =
    contrast("#000000", p.primary) > contrast("#ffffff", p.primary) ? "#000000" : "#ffffff";
  // Decorative border may be subtle. Interactive controls use a derived border.
  const controlBorder =
    Math.min(...surfaces.map(bg => contrast(p.border, p[bg]))) >= 3 ? p.border : p.muted;
  const css = {
    "--canvas": p.background,
    "--container": p.container,
    "--sidebar": p.sidebar,
    "--surface": p.panel,
    "--elevated": p.panelAlt,
    "--border": p.border,
    "--control-border": controlBorder,
    "--text": p.text,
    "--muted": p.muted,
    "--primary": p.primary,
    "--on-primary": onPrimary,
    "--accent": p.accent,
    "--success": p.success,
    "--warning": p.warning,
    "--danger": p.danger,
    colorScheme: luminance(p.background) > 0.5 ? "light" : "dark",
  };
  return { errors, css: errors.length ? undefined : css };
}
