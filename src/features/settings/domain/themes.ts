import type { ThemeColors, ThemeId } from "../../../shared/kernel/quest";

export interface ThemeDefinition {
  id: Exclude<ThemeId, "custom" | "system">;
  label: string;
  description: string;
  colors: ThemeColors;
}

export const THEMES: ThemeDefinition[] = [
  {
    id: "midnight",
    label: "Medianoche",
    description: "Oscuro con acentos violeta y cian.",
    colors: {
      background: "#0d0a17",
      container: "#100e1a",
      sidebar: "#151121",
      panel: "#1c182a",
      panelAlt: "#282137",
      border: "#443762",
      text: "#f4f0ff",
      muted: "#aaa0bd",
      primary: "#b28aff",
      accent: "#61e7ff",
      success: "#7effa2",
      warning: "#ffd56a",
      danger: "#ff6f7d",
    },
  },
  {
    id: "graphite",
    label: "Grafito",
    description: "Neutro, sobrio y de alto contraste.",
    colors: {
      background: "#121518",
      container: "#14181c",
      sidebar: "#191e23",
      panel: "#20262c",
      panelAlt: "#2a333b",
      border: "#47515b",
      text: "#f5f7f8",
      muted: "#a8b0b7",
      primary: "#9ba7b2",
      accent: "#77c7d9",
      success: "#76c893",
      warning: "#e9c46a",
      danger: "#ff969a",
    },
  },
  {
    id: "forest",
    label: "Bosque",
    description: "Oscuro con verdes naturales.",
    colors: {
      background: "#0d1915",
      container: "#101f19",
      sidebar: "#14261e",
      panel: "#192d24",
      panelAlt: "#243d31",
      border: "#355c4d",
      text: "#edf7f1",
      muted: "#9bb7aa",
      primary: "#67c587",
      accent: "#83d9c2",
      success: "#8ee3a5",
      warning: "#e8c66a",
      danger: "#ff9c95",
    },
  },
  {
    id: "light",
    label: "Claro",
    description: "Fondos claros y controles definidos.",
    colors: {
      background: "#f3f5fa",
      container: "#f3f5fa",
      sidebar: "#ffffff",
      panel: "#ffffff",
      panelAlt: "#edf0f7",
      border: "#b7c0d0",
      text: "#18202b",
      muted: "#5f6b7a",
      primary: "#6242ad",
      accent: "#065d73",
      success: "#0c6e3b",
      warning: "#875000",
      danger: "#a51f32",
    },
  },
];

export function getThemeColors(
  theme: ThemeId,
  customTheme: ThemeColors,
  systemLight = false
): ThemeColors {
  if (theme === "system") return getThemeColors(systemLight ? "light" : "midnight", customTheme);
  return theme === "custom"
    ? { ...THEMES[0].colors, ...customTheme }
    : (THEMES.find(candidate => candidate.id === theme)?.colors ?? THEMES[0].colors);
}
