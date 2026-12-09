import type { SavedTheme, ThemeColors } from "./quest";
export const THEME_COLOR_KEYS = [
  "background",
  "container",
  "sidebar",
  "panel",
  "panelAlt",
  "border",
  "text",
  "muted",
  "primary",
  "accent",
  "success",
  "warning",
  "danger",
] as const;
export function isThemeColors(value: unknown): value is ThemeColors {
  if (!value || typeof value !== "object") return false;
  const colors = value as Partial<ThemeColors>;
  return THEME_COLOR_KEYS.every(
    key => typeof colors[key] === "string" && /^#[0-9a-fA-F]{6}$/.test(colors[key])
  );
}
export function relativeLuminance(hex: string): number {
  const channels = hex
    .slice(1)
    .match(/.{2}/g)
    ?.map(channel => Number.parseInt(channel, 16) / 255)
    .map(channel =>
      channel <= 0.04045 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4)
    );
  return channels?.length === 3
    ? channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722
    : 0;
}
export function contrastRatio(a: string, b: string) {
  const x = relativeLuminance(a),
    y = relativeLuminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
export function themeContrastIssues(colors: ThemeColors) {
  const issues: string[] = [];
  for (const text of ["text", "muted"] as const)
    for (const surface of ["background", "container", "sidebar", "panel", "panelAlt"] as const)
      if (contrastRatio(colors[text], colors[surface]) < 4.5) issues.push(text + " / " + surface);
  for (const color of ["primary", "accent", "success", "warning", "danger"] as const)
    for (const surface of ["panel", "panelAlt"] as const)
      if (contrastRatio(colors[color], colors[surface]) < 4.5) issues.push(color + " / " + surface);
  return issues;
}
export function normalizeSavedThemes(value: unknown): SavedTheme[] {
  if (!Array.isArray(value)) return [];
  const ids = new Set<string>(),
    names = new Set<string>();
  return value.flatMap(item => {
    if (
      !item ||
      typeof item.id !== "string" ||
      typeof item.name !== "string" ||
      !isThemeColors(item.colors)
    )
      return [];
    const name = item.name.trim().slice(0, 80),
      key = name.toLocaleLowerCase();
    if (!name || ids.has(item.id) || names.has(key)) return [];
    ids.add(item.id);
    names.add(key);
    return [
      {
        id: item.id,
        name,
        colors: Object.fromEntries(
          THEME_COLOR_KEYS.map(key => [key, item.colors[key]])
        ) as unknown as ThemeColors,
      },
    ];
  });
}
export function saveTheme(items: SavedTheme[], name: string, colors: ThemeColors, id?: string) {
  const trimmed = name.trim();
  if (
    !trimmed ||
    trimmed.length > 80 ||
    !isThemeColors(colors) ||
    items.some(
      item => item.id !== id && item.name.toLocaleLowerCase() === trimmed.toLocaleLowerCase()
    )
  )
    return null;
  const next = { id: id ?? crypto.randomUUID(), name: trimmed, colors: { ...colors } };
  return id ? items.map(item => (item.id === id ? next : item)) : [...items, next];
}
export function exportTheme(theme: Pick<SavedTheme, "name" | "colors">) {
  return JSON.stringify(
    { format: "backlog-quest-theme", version: 1, name: theme.name, colors: theme.colors },
    null,
    2
  );
}
export function parseTheme(text: string): Pick<SavedTheme, "name" | "colors"> {
  const value = JSON.parse(text);
  if (
    value?.format !== "backlog-quest-theme" ||
    value.version !== 1 ||
    typeof value.name !== "string" ||
    !value.name.trim() ||
    value.name.trim().length > 80 ||
    !isThemeColors(value.colors)
  )
    throw new Error("Formato de tema inválido.");
  return {
    name: value.name.trim(),
    colors: Object.fromEntries(
      THEME_COLOR_KEYS.map(key => [key, value.colors[key]])
    ) as unknown as ThemeColors,
  };
}
export function normalizeFontScale(value: unknown) {
  return typeof value === "number" && [1, 1.1, 1.2].includes(value) ? value : 1;
}
