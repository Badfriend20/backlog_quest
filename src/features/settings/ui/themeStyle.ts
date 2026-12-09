import type { CSSProperties } from "react";
import type { ThemeColors, ThemeId } from "../../../shared/kernel/quest";
import { getThemeColors } from "../domain/themes";

import { contrastRatio, relativeLuminance } from "../../../shared/kernel/themePreferences";

function primaryTextColor(background: string): string {
  return contrastRatio(background, "#ffffff") >= contrastRatio(background, "#140b22")
    ? "#ffffff"
    : "#140b22";
}

export function themeStyle(
  theme: ThemeId,
  customTheme: ThemeColors,
  systemLight = false
): CSSProperties {
  const colors = getThemeColors(theme, customTheme, systemLight);
  const colorScheme = relativeLuminance(colors.background) > 0.45 ? "light" : "dark";
  return {
    colorScheme,
    color: colors.text,
    "--bg": colors.background,
    "--container": colors.container,
    "--sidebar": colors.sidebar,
    "--panel": colors.panel,
    "--panel-2": colors.panelAlt,
    "--panel-3": colors.panelAlt,
    "--panel-alt": colors.panelAlt,
    "--warning": colors.warning,
    "--shadow":
      colorScheme === "light"
        ? "0 10px 28px rgba(28, 40, 70, 0.12)"
        : "0 12px 32px rgba(0, 0, 0, 0.24)",
    "--radius-card": "16px",
    "--radius-control": "12px",
    "--duration-fast": "160ms",
    "--duration-normal": "220ms",
    "--border": colors.border,
    "--text": colors.text,
    "--muted": colors.muted,
    "--input": colors.panel,
    "--input-text": colors.text,
    "--purple": colors.primary,
    "--primary-text": primaryTextColor(colors.primary),
    "--purple-2": colors.primary,
    "--pink": colors.primary,
    "--cyan": colors.accent,
    "--green": colors.success,
    "--yellow": colors.warning,
    "--orange": colors.warning,
    "--red": colors.danger,
  } as CSSProperties;
}
