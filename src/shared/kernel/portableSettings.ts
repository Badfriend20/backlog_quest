import type { AppPreferences } from "./quest";
import { DASHBOARD_MODULES } from "./activityTools";
import { isThemeColors, normalizeSavedThemes } from "./themePreferences";
import { ROTATION_FACTORS } from "./rotationPreferences";

type Validator = (value: unknown) => boolean;
const boolean: Validator = value => typeof value === "boolean";
const string: Validator = value => typeof value === "string";
const oneOf = (values: readonly unknown[]): Validator => value => values.includes(value);
const integer = (min: number, max: number): Validator => value =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= min && value <= max;
const record = (value: unknown): value is Record<string, unknown> =>
  Boolean(value && typeof value === "object" && !Array.isArray(value));

function validSlots(value: unknown) {
  if (!Array.isArray(value) || !value.length) return false;
  return value.every(
    item =>
      record(item) &&
      typeof item.id === "string" &&
      Boolean(item.id) &&
      typeof item.label === "string" &&
      typeof item.custom === "boolean" &&
      Array.isArray(item.slots) &&
      item.slots.length === 2 &&
      item.slots.every(
        (slot, index) =>
          record(slot) &&
          slot.id === ["first", "second"][index] &&
          typeof slot.label === "string"
      )
  );
}

const validators: Partial<Record<keyof AppPreferences, Validator>> = {
  theme: oneOf(["midnight", "graphite", "forest", "light", "custom", "system"]),
  customTheme: isThemeColors,
  savedThemes: value =>
    Array.isArray(value) && normalizeSavedThemes(value).length === value.length,
  activeSavedThemeId: string,
  fontScale: oneOf([1, 1.1, 1.2]),
  motionPreference: oneOf(["system", "reduced"]),
  vocabularyProfile: oneOf(["generic", "gaming", "reading", "learning", "projects", "custom"]),
  customVocabulary: value => record(value) && Object.values(value).every(string),
  hidePrivateByDefault: boolean,
  compactCards: boolean,
  showTooltips: boolean,
  confirmDestructiveActions: boolean,
  autoSuggestNext: boolean,
  queueDisplayCount: integer(3, 30),
  deferPosition: integer(2, Number.MAX_SAFE_INTEGER),
  scheduleWeeks: integer(1, 12),
  weekStartsOn: oneOf([0, 1]),
  secondarySlotLabel: string,
  flexibleSlotLabel: string,
  activeSlotProfileId: string,
  slotProfiles: validSlots,
  rotationWeights: value =>
    record(value) &&
    ROTATION_FACTORS.every(key => {
      const weight = value[key];
      return typeof weight === "number" && Number.isFinite(weight) && weight >= 0 && weight <= 3;
    }),
  dashboardModules: value =>
    Array.isArray(value) && value.every(item => DASHBOARD_MODULES.includes(item)),
};

export function exportableSettings(preferences: AppPreferences): Partial<AppPreferences> {
  return Object.fromEntries(
    Object.entries(preferences).filter(
      ([key, value]) => Object.hasOwn(validators, key) && value !== undefined
    )
  );
}

export function validatePortableSettings(value: unknown): Partial<AppPreferences> {
  if (!record(value) || !Object.keys(value).length)
    throw new Error("No hay configuración compatible.");
  for (const [key, item] of Object.entries(value)) {
    const check = validators[key as keyof AppPreferences];
    if (!Object.hasOwn(validators, key) || !check?.(item))
      throw new Error("Configuración parcial no válida: " + key);
  }
  return structuredClone(value) as Partial<AppPreferences>;
}
