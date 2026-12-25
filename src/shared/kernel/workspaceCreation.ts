import type { AppPreferences, QuestData, VocabularyProfileId } from "./quest";
import type { WorkspaceCreation } from "./workspaces";
import { clearWorkspaceTracking } from "./workspaces";
import { normalizeOwnershipDisplayRules } from "./questSelectors";

const subscription = "Suscripción";
const suggested = {
  generic: {
    accessMethods: ["Propio", "Prestado", "Acceso libre"],
    kinds: ["herramienta", "espacio"],
  },
  gaming: {
    accessMethods: ["Propio", "Préstamo", subscription, "Gratuito"],
    kinds: ["console", "handheld", "computer"],
  },
  reading: {
    accessMethods: ["Propio", "Préstamo", "Biblioteca", subscription],
    kinds: ["lector electrónico", "tablet", "teléfono"],
  },
  learning: {
    accessMethods: ["Propio", "Acceso libre", subscription],
    kinds: ["computadora", "cuaderno", "aula"],
  },
  projects: {
    accessMethods: ["Propio", "Compartido", subscription],
    kinds: ["herramienta", "entorno", "espacio"],
  },
  custom: {
    accessMethods: ["Propio", "Compartido", "Acceso libre"],
    kinds: ["herramienta", "espacio"],
  },
} satisfies Record<VocabularyProfileId, { accessMethods: string[]; kinds: string[] }>;

const profiles = Object.keys(suggested);

function pickSelected<T extends { id: string; active: boolean }>(items: T[], ids: string[]) {
  const requested = new Set(ids);
  const found = items.filter(item => item.active && requested.has(item.id));
  if (found.length !== requested.size)
    throw new Error("El catálogo de origen cambió. Vuelve a seleccionar.");
  return found;
}

function distinct(values: string[]) {
  const names = new Map<string, string>();
  for (const value of values)
    if (value.trim()) names.set(value.trim().toLocaleLowerCase(), value.trim());
  return [...names.values()];
}

/** Copy only portable presentation preferences. Never copy filters, logs, templates or personal rules. */
function workspacePreferences(
  base: AppPreferences,
  source: AppPreferences,
  options: WorkspaceCreation,
  makeId: () => string
): AppPreferences {
  const presentation = options.appearance
    ? {
        theme: source.theme,
        customTheme: source.customTheme,
        fontScale: source.fontScale,
        motionPreference: source.motionPreference,
        compactCards: source.compactCards,
        showTooltips: source.showTooltips,
      }
    : {};
  const slotIds = new Map(
    options.planning
      ? source.slotProfiles.filter(item => item.custom).map(item => [item.id, makeId()])
      : []
  );
  const planning = options.planning
    ? {
        activeSlotProfileId: slotIds.get(source.activeSlotProfileId) ?? source.activeSlotProfileId,
        slotProfiles: source.slotProfiles.map(item => ({
          ...item,
          id: slotIds.get(item.id) ?? item.id,
        })),
        secondarySlotLabel: source.secondarySlotLabel,
        flexibleSlotLabel: source.flexibleSlotLabel,
        scheduleWeeks: source.scheduleWeeks,
        weekStartsOn: source.weekStartsOn,
        queueDisplayCount: source.queueDisplayCount,
        deferPosition: source.deferPosition,
        autoSuggestNext: source.autoSuggestNext,
        rotationWeights: source.rotationWeights,
      }
    : {};
  return structuredClone({
    ...base,
    ...presentation,
    ...planning,
    vocabularyProfile: options.profile,
    customVocabulary: options.profile === "custom" ? options.customVocabulary : {},
    hidePrivateByDefault: true,
    confirmDestructiveActions: true,
    activeView: "library",
    rules: [],
    queueFilters: undefined,
    smartCollections: [],
    periodGoals: [],
    activityTemplates: [],
    missionTemplates: [],
    savedThemes: [],
    activeSavedThemeId: undefined,
    quickCopyPresets: [],
    quickCopyPresetsReady: true,
    ownershipDisplayRules: {},
  });
}

export function createIndependentWorkspace(
  defaults: QuestData,
  source: QuestData,
  options: WorkspaceCreation,
  makeId: () => string = () => crypto.randomUUID()
): QuestData {
  const name = options.name.trim();
  if (!name || name.length > 60 || !profiles.includes(options.profile))
    throw new Error("Nombre o tipo de espacio inválido.");
  const base = clearWorkspaceTracking(defaults, name);
  const channels = pickSelected(source.catalogs.platforms, options.catalogs.channelIds);
  const resources = pickSelected(source.platforms, options.catalogs.resourceIds);
  if (options.catalogs.accessMethods.some(item => !source.catalogs.ownership.includes(item)))
    throw new Error("Las formas de acceso del origen cambiaron.");
  const resourceIds = new Map(resources.map(item => [item.id, makeId()]));
  const channelIds = new Map(channels.map(item => [item.id, makeId()]));
  const suggestions = options.suggestedCatalogs
    ? suggested[options.profile]
    : { accessMethods: [], kinds: [] };
  const ownership = distinct([...options.catalogs.accessMethods, ...suggestions.accessMethods]);
  const preferences = workspacePreferences(base.preferences, source.preferences, options, makeId);
  return {
    ...base,
    preferences: {
      ...preferences,
      ownershipDisplayRules: normalizeOwnershipDisplayRules(ownership, {}),
    },
    catalogs: {
      ...base.catalogs,
      platforms: channels.map(item => ({
        ...structuredClone(item),
        id: channelIds.get(item.id)!,
        compatibleResourceIds: item.compatibleResourceIds?.flatMap(id =>
          resourceIds.has(id) ? [resourceIds.get(id)!] : []
        ),
      })),
      ownership,
      deviceKinds: distinct([...resources.map(item => item.kind), ...suggestions.kinds]),
    },
    // Copy the selected resource description, not its personal operational notes.
    platforms: resources.map(item => ({
      ...structuredClone(item),
      id: resourceIds.get(item.id)!,
      notes: "",
    })),
  };
}
