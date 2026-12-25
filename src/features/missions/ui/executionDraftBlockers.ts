import type {
  Activity,
  MissionFormValue,
  QuestData,
  VocabularyTerms,
} from "../../../shared/kernel/quest";
import { executionContextChoices } from "./ExecutionContextFields";

export function executionDraftBlockers(
  data: QuestData,
  game: Activity,
  draft: MissionFormValue,
  terms: VocabularyTerms,
  {
    past,
    mayCorrect,
    changedAccess,
    hasMission,
    conflicts,
  }: {
    past: boolean;
    mayCorrect: boolean;
    changedAccess: boolean;
    hasMission: boolean;
    conflicts: { length: number };
  }
) {
  const choices = executionContextChoices(data, game, draft);
  return [
    game.archived &&
      !past &&
      `La actividad está archivada. Reactívala antes de iniciar o editar ${terms.journey}.`,
    choices.copy?.retired && !past && `Selecciona ${terms.variant} que no esté retirada.`,
    choices.needsLink &&
      !(draft.linkResourceToAccess && choices.canLink) &&
      `Resuelve la relación entre ${terms.resource} y ${terms.variant} en la sección anterior.`,
    changedAccess &&
      !(mayCorrect && draft.correctContext) &&
      !draft.sameProgressConfirmed &&
      "Confirma que se conserva el mismo progreso o elige corregir el dato registrado.",
    draft.intent === "continue" &&
      !draft.journeyId &&
      !hasMission &&
      `Selecciona ${terms.journey} que quieres continuar.`,
    conflicts.length > 0 &&
      !draft.replaceOccupied &&
      "La agenda tiene franjas ocupadas. Revisa Agenda y elige otra franja o confirma cuáles aplazar.",
    !past &&
      draft.sessions.length > 0 &&
      (!Number.isInteger(draft.durationMin) ||
        !Number.isInteger(draft.durationMax) ||
        draft.durationMin < 10 ||
        draft.durationMax > 600 ||
        draft.durationMin > draft.durationMax) &&
      "La duración de la agenda debe estar entre 10 y 600 minutos; el máximo no puede ser menor al mínimo.",
  ].filter((item): item is string => typeof item === "string");
}
