import type { QuestData, Journey } from "../../../shared/kernel/quest";
import {
  RelationSummaryGrid,
  RelationCard,
  RelationHeader,
  RelationBadges,
} from "../../../shared/ui";
import { activityStatusLabel, capitalizeTerm, useVocabulary } from "../../../shared/vocabulary";

export function GamePlaythroughCard({ data, play }: { data: QuestData; play: Journey }) {
  const terms = useVocabulary();
  const missing = "Sin registrar";
  const mission = data.missions.find(item => item.playthroughId === play.id);
  return (
    <RelationCard $editing={false}>
      <RelationHeader>
        <strong>
          {capitalizeTerm(terms.journey)} #{play.number}
        </strong>
        <RelationBadges>
          {mission && <span>{capitalizeTerm(terms.mission)}</span>}
          <span>{activityStatusLabel(play.status, terms)}</span>
        </RelationBadges>
      </RelationHeader>
      <RelationSummaryGrid>
        <div>
          <dt>{capitalizeTerm(terms.content)}</dt>
          <dd>{play.contentTitle || "Actividad completa"}</dd>
        </div>
        <div>
          <dt>{capitalizeTerm(terms.variant)}</dt>
          <dd>{play.platform || missing}</dd>
        </div>
        <div>
          <dt>{capitalizeTerm(terms.resource)}</dt>
          <dd>{play.device || missing}</dd>
        </div>
        <div>
          <dt>Fecha de inicio</dt>
          <dd>{play.startedAt || missing}</dd>
        </div>
        <div>
          <dt>Fecha final</dt>
          <dd>{play.finishedAt || missing}</dd>
        </div>
      </RelationSummaryGrid>
      {play.notes && <p className="copy-summary-notes">{play.notes}</p>}
    </RelationCard>
  );
}
