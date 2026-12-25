import type { ExecutionContext } from "../../../shared/kernel/journeyModel";
import { useState } from "react";
import type {
  Activity,
  Journey,
  Mission,
  MissionFormValue,
  QuestData,
} from "../../../shared/kernel/quest";

const closed = new Set(["Terminado", "Completado", "Abandonado"]);
function initialDraft(gameId: string, context?: ExecutionContext): MissionFormValue {
  return {
    gameId,
    intent: "new",
    contentId: "",
    copyId: context?.accessId ?? "",
    activeDevice: "",
    activeDeviceId: context?.resourceId ?? "",
    slotId: "flexible",
    sessions: [],
    durationMin: 30,
    durationMax: 60,
    notes: "",
    replaceOccupied: false,
  };
}

function continuation(
  data: QuestData,
  game: Activity,
  play?: Journey,
  mission?: Mission
): MissionFormValue {
  const linked =
    mission ??
    data.missions.find(item => item.gameId === game.id && item.playthroughId === play?.id);
  const rule = data.scheduleRules.find(item => item.missionId === linked?.id);
  const agenda = play?.execution?.agenda;
  return {
    ...initialDraft(game.id),
    intent: "continue",
    correctContext: Boolean(mission && mission.status !== "planned"),
    journeyId: play?.id ?? linked?.playthroughId,
    contentId: play?.contentId || linked?.contentId || "",
    copyId: play?.copyId || linked?.copyId || "",
    activeDeviceId: play?.deviceId || linked?.activeDeviceId || "",
    notes: play?.notes || linked?.notes || "",
    sessions: agenda?.slots ?? rule?.sessions ?? [],
    durationMin: agenda?.durationMin ?? rule?.durationMin ?? 30,
    durationMax: agenda?.durationMax ?? rule?.durationMax ?? 60,
  };
}

export function useExecutionDraft(
  data: QuestData,
  mission: Mission | null,
  initialGameId: string | null,
  initialContext?: ExecutionContext
) {
  const initialGame =
    data.games.find(item => item.id === (mission?.gameId ?? initialGameId)) ?? data.games[0];
  const [draft, setDraft] = useState(() =>
    mission && initialGame
      ? continuation(
          data,
          initialGame,
          initialGame.playthroughs.find(item => item.id === mission.playthroughId),
          mission
        )
      : initialDraft(initialGame?.id ?? "", initialContext)
  );
  const [initial] = useState(JSON.stringify(draft));
  const [revision, setRevision] = useState(0);
  const game = data.games.find(item => item.id === draft.gameId);
  const openJourneys =
    game?.playthroughs.filter(item => !closed.has(item.status) && !item.finishedAt) ?? [];
  const selected = openJourneys.find(item => item.id === draft.journeyId);
  function replace(next: MissionFormValue) {
    setDraft(next);
    setRevision(current => current + 1);
  }
  function chooseIntent(intent: MissionFormValue["intent"]) {
    replace({
      ...initialDraft(
        draft.gameId,
        draft.gameId === initialGameId && (intent === "new" || intent === "plan")
          ? initialContext
          : undefined
      ),
      intent,
    });
  }
  function chooseJourney(id: string) {
    if (game)
      replace(
        id
          ? continuation(
              data,
              game,
              openJourneys.find(item => item.id === id)
            )
          : { ...initialDraft(game.id), intent: "continue" }
      );
  }
  return {
    draft,
    game,
    openJourneys,
    selected,
    revision,
    dirty: initial !== JSON.stringify(draft),
    patch: (value: Partial<MissionFormValue>) => setDraft(current => ({ ...current, ...value })),
    chooseIntent,
    chooseJourney,
    chooseGame: (id: string) => replace(initialDraft(id)),
  };
}
