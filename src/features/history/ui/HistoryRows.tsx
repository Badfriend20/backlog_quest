import { formatDate, statusClass } from "../../../shared/kernel/questSelectors";
import { Button, EntityThumbnail, StatusChip } from "../../../shared/ui";
import { activityStatusLabel, capitalizeTerm, useVocabulary } from "../../../shared/vocabulary";
import type { HistoryRow } from "../domain/history";
const UNKNOWN_LABEL = "Por confirmar";
export function HistoryRows({
  rows,
  onSelectGame,
  onSelectJourney,
}: {
  rows: HistoryRow[];
  onSelectGame(id: string): void;
  onSelectJourney(gameId: string, journeyId: string): void;
}) {
  const terms = useVocabulary();
  return (
    <>
      {" "}
      <section className="history-mobile" aria-label="Historial cronológico">
        {rows.map(({ game, play }) => (
          <article key={game.id + ":" + play.id} className="history-entry">
            <div className="history-entry-top">
              <small>{formatDate(play.finishedAt ?? play.startedAt)}</small>
              <StatusChip tone={statusClass(play.status)}>
                {activityStatusLabel(play.status, terms)}
              </StatusChip>
            </div>
            <h3>
              <EntityThumbnail src={game.cover} label={game.title} />
            </h3>
            <p>
              {capitalizeTerm(terms.journey)} #{play.number} ·{" "}
              {play.contentTitle ??
                game.contents.find(content => content.id === play.contentId)?.title ??
                "Principal"}
            </p>
            <p>
              {play.platform || UNKNOWN_LABEL} · {play.device || UNKNOWN_LABEL}
            </p>
            {play.notes && <p>{play.notes}</p>}
            <Button size="compact" onClick={() => onSelectGame(game.id)}>
              Ver {terms.activity}
            </Button>{" "}
            <Button size="compact" onClick={() => onSelectJourney(game.id, play.id)}>
              Ver {terms.journey}
            </Button>
          </article>
        ))}
      </section>
      <section className="table-wrap" aria-label="Historial desplazable">
        <table>
          <thead>
            <tr>
              <th>{capitalizeTerm(terms.activity)}</th>
              <th>{capitalizeTerm(terms.journey)}</th>
              <th>{capitalizeTerm(terms.content)}</th>
              <th>{capitalizeTerm(terms.channel)} histórico</th>
              <th>Estado</th>
              <th>{capitalizeTerm(terms.resource)}</th>
              <th>Final</th>
              <th>Notas</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map(({ game, play }) => {
              return (
                <tr key={game.id + ":" + play.id}>
                  <td>
                    <button
                      type="button"
                      className="table-link"
                      onClick={() => onSelectGame(game.id)}
                    >
                      <EntityThumbnail src={game.cover} label={game.title} size="tiny" />
                    </button>
                  </td>
                  <td>#{play.number}</td>
                  <td>
                    {play.contentTitle ??
                      game.contents.find(content => content.id === play.contentId)?.title ??
                      "Principal"}
                  </td>
                  <td>{play.platform || UNKNOWN_LABEL}</td>
                  <td>
                    <StatusChip tone={statusClass(play.status)}>
                      {activityStatusLabel(play.status, terms)}
                    </StatusChip>
                  </td>
                  <td>{play.device || UNKNOWN_LABEL}</td>
                  <td>{formatDate(play.finishedAt)}</td>
                  <td>{play.notes || "—"}</td>
                  <td>
                    <Button size="compact" onClick={() => onSelectJourney(game.id, play.id)}>
                      Ver {terms.journey}
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </>
  );
}
