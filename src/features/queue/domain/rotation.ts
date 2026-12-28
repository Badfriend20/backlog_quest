import type {
  Activity,
  Journey,
  QuestData,
  QueueItem,
  RotationWeights,
} from "../../../shared/kernel/quest";
import { normalizeRotationWeights, localDateKey } from "../../../shared/kernel/rotationPreferences";
import {
  copyDeviceIds,
  resolveCopyPlatform,
  selectableCopyDeviceIds,
  unresolvedDependencies,
} from "../../../shared/kernel/questSelectors";

const PRIORITY_SCORE: Readonly<Record<string, number>> = {
  S: 40,
  Alta: 24,
  Media: 12,
  Baja: 0,
};
const DEVICE_PRIORITY_SCORE: Readonly<Record<string, number>> = {
  S: 8,
  Alta: 6,
  Media: 3,
  Baja: 0,
};
const MAX_RECENCY_DEBT = 24;
const MAX_RECENCY_DAYS = 30;
const SKIPPED_USE_SCORE = 4;
const MAX_SKIPPED_USES_DEBT = 20;
const NEW_DEVICE_DEBT = 22;
const ACTIVE_DEVICE_PENALTY = 14;
const PINNED_MANUAL_ORDER_BONUS = 32;
const RECOMMENDED_DEVICE_PENALTY = 18;
const THIRD_DEVICE_REPEAT_PENALTY = 18;
const DAY_IN_MILLISECONDS = 86_400_000;

interface DeviceActivity {
  deviceId: string;
  at: string;
}

export interface RotationScoreBreakdown {
  priority: number;
  manualOrder: number;
  rotationDebt: number;
  devicePriority: number;
  activeDevicePenalty: number;
  diversityAdjustment: number;
}

export interface RotationCandidate {
  item: QueueItem;
  game: Activity;
  copyId?: string;
  deviceId?: string;
  deviceLabel?: string;
  lastUsedOn?: string;
  score: number;
  breakdown: RotationScoreBreakdown;
}

export interface RotationPlan {
  candidates: RotationCandidate[];
  generatedAt: string;
}

export interface RotationPlanOptions {
  limit?: number;
  referenceDate?: string | Date;
  weights?: Partial<RotationWeights>;
  eligibleIds?: ReadonlySet<string>;
  includePrivate?: boolean;
  resourceId?: string;
  channelId?: string;
}

export function explainRotationCandidate(candidate: RotationCandidate): string {
  const device = candidate.deviceLabel || "Este recurso";
  const b = candidate.breakdown;
  if (b.diversityAdjustment < 0)
    return "El recurso ya aparece en la lista; se aplica una penalización para diversificar.";
  if (
    candidate.deviceId &&
    candidate.item.preferredDeviceId !== candidate.deviceId &&
    b.rotationDebt > 0
  )
    return `Se propone ${device} para favorecer la rotación.`;
  if (b.activeDevicePenalty > 0)
    return `${device} ya tiene una misión activa; se aplica una penalización.`;
  if (candidate.item.pinned && candidate.item.pinnedPosition && b.manualOrder > 0)
    return `Posición fija #${candidate.item.pinnedPosition} disponible; se suma su influencia manual.`;
  const factors = [
    { value: b.priority, label: "La prioridad de la actividad aporta la mayor puntuación." },
    { value: b.manualOrder, label: "La posición manual aporta la mayor puntuación." },
    { value: b.rotationDebt, label: `${device} acumula deuda por rotación.` },
    { value: b.devicePriority, label: "La prioridad del recurso aporta la mayor puntuación." },
  ].sort((a, b) => b.value - a.value);
  return factors[0].value > 0 ? factors[0].label : "Sin aportes positivos con estos pesos.";
}

export function isRotationEligible(
  data: QuestData,
  item: QueueItem,
  referenceDate: string | Date
): boolean {
  if (item.state !== "queued" && item.state !== "replay") return false;
  const game = data.games.find(candidate => candidate.id === item.gameId);
  if (!game || game.archived) return false;
  const referenceDay = localDateKey(new Date(referenceDate));
  const availabilityDates = [item.availableFrom, game.availableFrom].filter(
    (date): date is string => Boolean(date)
  );
  if (availabilityDates.some(date => date > referenceDay)) return false;
  if (unresolvedDependencies(data, game).length > 0) return false;
  return rotationContexts(data, game, item).length > 0;
}

interface RotationContext {
  copyId?: string;
  deviceId?: string;
}

/** Only suggest existing links; an explicit fixed assignment restricts the candidates. */
function rotationContexts(
  data: QuestData,
  game: Activity,
  item: QueueItem,
  options: Pick<RotationPlanOptions, "resourceId" | "channelId"> = {}
): RotationContext[] {
  if (item.deviceFixed && !item.preferredDeviceId) return [];
  if (!game.copies.length) {
    const device = data.platforms.find(entry => entry.id === item.preferredDeviceId);
    return !options.channelId &&
      (!options.resourceId || options.resourceId === device?.id) &&
      (!item.deviceFixed || device?.active === true) &&
      device?.active !== false
      ? [{ deviceId: device?.id }]
      : [];
  }
  return game.copies.flatMap(copy => {
    const channel = resolveCopyPlatform(data.catalogs.platforms, copy.platformId, copy.library);
    if (
      copy.retired ||
      channel?.active === false ||
      (item.deviceFixed && item.preferredCopyId && item.preferredCopyId !== copy.id) ||
      (options.channelId && channel?.id !== options.channelId)
    )
      return [];
    const linked = selectableCopyDeviceIds(data, copy);
    if (linked.length)
      return linked
        .filter(
          id =>
            (!options.resourceId || id === options.resourceId) &&
            (!item.deviceFixed || id === item.preferredDeviceId)
        )
        .map(deviceId => ({ copyId: copy.id, deviceId }));
    // A modality with no recorded resource remains usable without guessing a link.
    return !item.deviceFixed && !options.resourceId && !copyDeviceIds(data, copy).length
      ? [{ copyId: copy.id }]
      : [];
  });
}

type RecordUse = (deviceId: string | null | undefined, date: string | null | undefined) => void;

function recordJourneyActivity(journey: Journey, day: string, record: RecordUse) {
  const execution = journey.execution;
  if (!execution) {
    if (journey.status !== "Planificado")
      record(journey.deviceId, journey.finishedAt ?? journey.startedAt);
    return;
  }
  if (execution.state === "planned") return;
  let started = execution.startedOn;
  for (const previous of execution.previousContexts) {
    record(previous.context.resourceId, previous.endedOn <= day ? previous.endedOn : started);
    started = previous.endedOn;
  }
  record(
    execution.context.resourceId,
    execution.endedOn && execution.endedOn <= day ? execution.endedOn : started
  );
}

function collectRecentDeviceActivity(data: QuestData, referenceDate: Date): DeviceActivity[] {
  const day = localDateKey(referenceDate);
  const events = new Map<string, DeviceActivity>();
  const record: RecordUse = (deviceId, date) => {
    if (!deviceId || !date || date.slice(0, 10) > day || !Number.isFinite(Date.parse(date))) return;
    const at = date.slice(0, 10);
    events.set(`${deviceId}:${at}`, { deviceId, at });
  };
  for (const game of data.games)
    for (const journey of game.playthroughs) recordJourneyActivity(journey, day, record);
  return [...events.values()].sort((a, b) => b.at.localeCompare(a.at));
}

function calculateDeviceRotationDebt(
  activity: DeviceActivity[],
  deviceId: string,
  referenceDate: Date
): number {
  const last = activity.find(event => event.deviceId === deviceId);
  const subsequent = activity.filter(
    event => event.deviceId !== deviceId && (!last || event.at > last.at)
  );
  const skippedUseDebt = Math.min(MAX_SKIPPED_USES_DEBT, subsequent.length * SKIPPED_USE_SCORE);
  if (!last) return NEW_DEVICE_DEBT + skippedUseDebt;
  const elapsedDays =
    (Date.parse(localDateKey(referenceDate)) - Date.parse(last.at)) / DAY_IN_MILLISECONDS;
  const recencyDebt = Math.min(
    MAX_RECENCY_DEBT,
    (Math.max(0, elapsedDays - 1) / (MAX_RECENCY_DAYS - 1)) * MAX_RECENCY_DEBT
  );
  return Math.round((recencyDebt + skippedUseDebt) * 100) / 100;
}

function preferenceMatch(candidate: RotationCandidate): number {
  return (
    Number(Boolean(candidate.deviceId && candidate.deviceId === candidate.item.preferredDeviceId)) *
      2 +
    Number(Boolean(candidate.copyId && candidate.copyId === candidate.item.preferredCopyId))
  );
}

function compareCandidates(a: RotationCandidate, b: RotationCandidate): number {
  return (
    b.score - a.score ||
    a.item.position - b.item.position ||
    a.game.id.localeCompare(b.game.id) ||
    preferenceMatch(b) - preferenceMatch(a) ||
    (a.copyId ?? "").localeCompare(b.copyId ?? "") ||
    (a.deviceId ?? "").localeCompare(b.deviceId ?? "")
  );
}

function applyDiversity(
  candidate: RotationCandidate,
  remaining: RotationCandidate[],
  selected: RotationCandidate[],
  weight: number
): RotationCandidate {
  const previous = selected.slice(-2);
  const repeatsDevice =
    Boolean(candidate.deviceId) &&
    previous.length === 2 &&
    previous.every(entry => entry.deviceId === candidate.deviceId);
  const hasAlternative = remaining.some(
    entry => entry.deviceId && entry.deviceId !== candidate.deviceId
  );
  const alreadyRecommended = selected.filter(entry => entry.deviceId === candidate.deviceId).length;
  const repeatPenalty = repeatsDevice ? THIRD_DEVICE_REPEAT_PENALTY : 0;
  const penalty =
    candidate.deviceId && hasAlternative
      ? alreadyRecommended * RECOMMENDED_DEVICE_PENALTY + repeatPenalty
      : 0;
  const diversityAdjustment = Math.round(-penalty * weight * 100) / 100;
  return {
    ...candidate,
    score: Math.round((candidate.score + diversityAdjustment) * 100) / 100,
    breakdown: { ...candidate.breakdown, diversityAdjustment },
  };
}

export function buildRotationPlan(
  data: QuestData,
  options: RotationPlanOptions = {}
): RotationPlan {
  const generatedAt = (
    options.referenceDate ? new Date(options.referenceDate) : new Date()
  ).toISOString();
  const referenceDate = new Date(generatedAt);
  const deviceActivity = collectRecentDeviceActivity(data, referenceDate);
  const weights = normalizeRotationWeights(options.weights ?? data.preferences.rotationWeights);
  const games = new Map(data.games.map(game => [game.id, game]));
  const debt = new Map(
    data.platforms.map(device => [
      device.id,
      calculateDeviceRotationDebt(deviceActivity, device.id, referenceDate),
    ])
  );
  const baseCandidates = data.queue
    .filter(
      item =>
        (!options.eligibleIds || options.eligibleIds.has(item.gameId)) &&
        isRotationEligible(data, item, generatedAt)
    )
    .flatMap((item): RotationCandidate[] => {
      const game = games.get(item.gameId);
      if (
        !game ||
        (game.private && !(options.includePrivate ?? !data.preferences.hidePrivateByDefault))
      )
        return [];
      return rotationContexts(data, game, item, options).map(({ copyId, deviceId }) => {
        const device = data.platforms.find(candidate => candidate.id === deviceId);
        const breakdown: RotationScoreBreakdown = {
          priority: PRIORITY_SCORE[game.priority] ?? 0,
          manualOrder:
            Math.max(0, 26 - item.position * 2) +
            (item.pinned && item.pinnedPosition ? PINNED_MANUAL_ORDER_BONUS : 0),
          rotationDebt: deviceId ? (debt.get(deviceId) ?? 0) : 0,
          devicePriority: device ? (DEVICE_PRIORITY_SCORE[device.priority] ?? 0) : 0,
          activeDevicePenalty:
            deviceId &&
            data.missions.some(
              mission => mission.status === "active" && mission.activeDeviceId === deviceId
            )
              ? ACTIVE_DEVICE_PENALTY
              : 0,
          diversityAdjustment: 0,
        };
        for (const key of Object.keys(weights) as (keyof RotationWeights)[])
          breakdown[key] = Math.round(breakdown[key] * weights[key] * 100) / 100;
        return {
          item,
          game,
          copyId,
          deviceId,
          deviceLabel: device?.name,
          lastUsedOn: deviceActivity.find(event => event.deviceId === deviceId)?.at,
          score:
            breakdown.priority +
            breakdown.manualOrder +
            breakdown.rotationDebt +
            breakdown.devicePriority -
            breakdown.activeDevicePenalty,
          breakdown,
        };
      });
    });
  let remaining = [...baseCandidates];
  const candidates: RotationCandidate[] = [];
  const limit = Math.max(0, options.limit ?? remaining.length);
  while (remaining.length > 0 && candidates.length < limit) {
    const ranked = remaining
      .map(candidate =>
        applyDiversity(candidate, remaining, candidates, weights.diversityAdjustment)
      )
      .sort(compareCandidates);
    const selected = ranked[0];
    candidates.push(selected);
    remaining = remaining.filter(candidate => candidate.game.id !== selected.game.id);
  }

  return { candidates, generatedAt };
}
