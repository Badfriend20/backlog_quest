import type { RotationCandidate } from "./rotation";

export type RankedCandidate = { candidate: RotationCandidate; rank: number };
export type RotationComparisonRow = {
  id: string;
  title: string;
  current?: RankedCandidate;
  simulated?: RankedCandidate;
};

export function compareRotationPlans(
  current: readonly RotationCandidate[],
  simulated: readonly RotationCandidate[],
  order: "current" | "simulated" = "simulated"
): RotationComparisonRow[] {
  const ranked = (candidates: readonly RotationCandidate[]) =>
    new Map(
      candidates.map((candidate, index) => [candidate.game.id, { candidate, rank: index + 1 }])
    );
  const before = ranked(current);
  const after = ranked(simulated);
  const primary = order === "current" ? before : after;
  const secondary = order === "current" ? after : before;
  const ids = [...new Set([...primary.keys(), ...secondary.keys()])];
  return ids.map(id => {
    const current = before.get(id);
    const simulated = after.get(id);
    return {
      id,
      title: (simulated ?? current)!.candidate.game.title,
      current,
      simulated,
    };
  });
}
