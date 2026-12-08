import type { HistoryRow } from "../domain/history";
import { Button, Modal, ModalActions } from "../../../shared/ui";
import { formatDate } from "../../../shared/kernel/questSelectors";
import { activityStatusLabel, capitalizeTerm, useVocabulary } from "../../../shared/vocabulary";
export function HistoryJourneyModal({
  row,
  onClose,
  onOpenActivity,
}: {
  row: HistoryRow;
  onClose(): void;
  onOpenActivity(id: string): void;
}) {
  const { game, play } = row;
  const terms = useVocabulary();
  return (
    <Modal
      title={capitalizeTerm(terms.journey) + " #" + play.number + " · " + game.title}
      eyebrow="HISTORIAL"
      onClose={onClose}
    >
      <dl>
        <dt>Resultado</dt>
        <dd>{activityStatusLabel(play.status, terms)}</dd>
        <dt>{capitalizeTerm(terms.content)}</dt>
        <dd>
          {play.contentTitle ??
            game.contents.find(c => c.id === play.contentId)?.title ??
            "Sin identificar"}
        </dd>
        <dt>{capitalizeTerm(terms.channel)} histórico</dt>
        <dd>{play.platform || "Por confirmar"}</dd>
        <dt>{capitalizeTerm(terms.resource)} histórico</dt>
        <dd>{play.device || "Por confirmar"}</dd>
        <dt>Inicio</dt>
        <dd>{formatDate(play.startedAt)}</dd>
        <dt>Final</dt>
        <dd>{formatDate(play.finishedAt)}</dd>
        <dt>Notas</dt>
        <dd>{play.notes || "Sin notas"}</dd>
      </dl>
      <ModalActions>
        <Button onClick={onClose}>Cerrar</Button>
        <Button
          variant="primary"
          onClick={() => {
            onClose();
            onOpenActivity(game.id);
          }}
        >
          Ver {terms.activity}
        </Button>
      </ModalActions>
    </Modal>
  );
}
