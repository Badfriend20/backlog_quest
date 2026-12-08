import type { Activity, QuestData, QueueItem, RotationWeights } from "../../../shared/kernel/quest";
import { normalizeRotationWeights, localDateKey } from "../../../shared/kernel/rotationPreferences";
import { unresolvedDependencies } from "../../../shared/kernel/questSelectors";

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
const SKIPPED_COMPLETION_SCORE = 4;
const MAX_SKIPPED_COMPLETIONS_DEBT = 20;
const NEW_DEVICE_DEBT = 22;
const ACTIVE_DEVICE_PENALTY = 14;
const PINNED_MANUAL_ORDER_BONUS = 32;
const THIRD_DEVICE_REPEAT_PENALTY = 36;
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
  deviceId?: string;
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
}

export function explainRotationCandidate(candidate: RotationCandidate): string {
  const device = candidate.item.preferredDevice || "Este recurso";
  const b = candidate.breakdown;
  if (b.diversityAdjustment < 0)
    return "La repetición del recurso reduce la puntuación para diversificar.";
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
  const preferredDevice = data.platforms.find(device => device.id === item.preferredDeviceId);
  const copy = game.copies.find(candidate => candidate.id === item.preferredCopyId);
  const channel = data.catalogs.platforms.find(candidate => candidate.id === copy?.platformId);
  if (channel?.active === false) return false;
  if (
    preferredDevice &&
    channel?.compatibleResourceIds !== undefined &&
    !channel.compatibleResourceIds.includes(preferredDevice.id)
  )
    return false;
  return preferredDevice?.active !== false;
}

function collectRecentDeviceActivity(data: QuestData): DeviceActivity[] {
  const coveredJourneyIds = new Set<string>();
  const fromLog = data.activityLog.flatMap(event => {
    if (event.type !== "mission-finished" || !event.missionId) return [];
    const mission = data.missions.find(candidate => candidate.id === event.missionId);
    if (!mission?.activeDeviceId) return [];
    if (mission.playthroughId) coveredJourneyIds.add(mission.playthroughId);
    return [{ deviceId: mission.activeDeviceId, at: event.at }];
  });
  const fromJourneys = data.games.flatMap(game =>
    game.playthroughs.flatMap(journey =>
      journey.finishedAt && journey.deviceId && !coveredJourneyIds.has(journey.id)
        ? [{ deviceId: journey.deviceId, at: journey.finishedAt }]
        : []
    )
  );
  return [...fromLog, ...fromJourneys].sort(
    (a, b) => new Date(b.at).getTime() - new Date(a.at).getTime()
  );
}

function calculateDeviceRotationDebt(
  activity: DeviceActivity[],
  deviceId: string,
  referenceDate: Date
): number {
  const knownActivity = activity.filter(
    event => new Date(event.at).getTime() <= referenceDate.getTime()
  );
  const lastIndex = knownActivity.findIndex(event => event.deviceId === deviceId);
  if (lastIndex < 0) return NEW_DEVICE_DEBT;
  const lastUsedAt = new Date(knownActivity[lastIndex].at).getTime();
  const elapsedDays = Math.max(0, (referenceDate.getTime() - lastUsedAt) / DAY_IN_MILLISECONDS);
  const recencyDebt = Math.min(
    MAX_RECENCY_DEBT,
    (Math.max(0, elapsedDays - 1) / (MAX_RECENCY_DAYS - 1)) * MAX_RECENCY_DEBT
  );
  const skippedCompletionsDebt = Math.min(
    MAX_SKIPPED_COMPLETIONS_DEBT,
    lastIndex * SKIPPED_COMPLETION_SCORE
  );
  return Math.round((recencyDebt + skippedCompletionsDebt) * 100) / 100;
}

function compareCandidates(a: RotationCandidate, b: RotationCandidate): number {
  return (
    b.score - a.score || a.item.position - b.item.position || a.game.id.localeCompare(b.game.id)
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
  const diversityAdjustment =
    repeatsDevice && hasAlternative
      ? Math.round(-THIRD_DEVICE_REPEAT_PENALTY * weight * 100) / 100
      : 0;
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
  const deviceActivity = collectRecentDeviceActivity(data);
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
    .map((item): RotationCandidate | null => {
      const game = games.get(item.gameId);
      if (
        !game ||
        (game.private && !(options.includePrivate ?? !data.preferences.hidePrivateByDefault))
      )
        return null;
      const device = data.platforms.find(candidate => candidate.id === item.preferredDeviceId);
      const deviceId = device?.id;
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
        deviceId,
        score:
          breakdown.priority +
          breakdown.manualOrder +
          breakdown.rotationDebt +
          breakdown.devicePriority -
          breakdown.activeDevicePenalty,
        breakdown,
      };
    })
    .filter((candidate): candidate is RotationCandidate => Boolean(candidate));
  const remaining = [...baseCandidates];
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
    remaining.splice(
      remaining.findIndex(candidate => candidate.game.id === selected.game.id),
      1
    );
  }

  return { candidates, generatedAt };
}
