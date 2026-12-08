import { useSessionViewState } from "../../../shared/ui";
import type { QuestData } from "../../../shared/kernel/quest";
import { formatDate, normalize, statusClass } from "../../../shared/kernel/questSelectors";
import { Button, StatusChip } from "../../../shared/ui";
import { HistoryScope } from "./HistoryStyles";
import { HistoryStatistics } from "./HistoryStatistics";
import { activityStatusLabel, capitalizeTerm, useVocabulary } from "../../../shared/vocabulary";

const UNKNOWN_LABEL = "Por confirmar";

export function HistoryView({
  data,
  onSelectGame,
}: {
  data: QuestData;
  onSelectGame: (id: string) => void;
}) {
  const terms = useVocabulary();
  const [query, setQuery] = useSessionViewState("history:query", "");
  const [status, setStatus] = useSessionViewState("history:status", "");
  const [device, setDevice] = useSessionViewState("history:device", "");
  const rows = data.games
    .filter(game => !data.preferences.hidePrivateByDefault || !game.private)
    .flatMap(game => game.playthroughs.map(play => ({ game, play })))
    .filter(
      ({ game, play }) =>
        normalize(`${game.title} ${play.contentTitle ?? ""} ${play.notes}`).includes(
          normalize(query)
        ) &&
        (!status || status === play.status) &&
        (!device || device === play.deviceId)
    )
    .sort(
      (a, b) =>
        (b.play.finishedAt ?? b.play.startedAt ?? "").localeCompare(
          a.play.finishedAt ?? a.play.startedAt ?? ""
        ) || a.game.title.localeCompare(b.game.title, "es")
    );
  return (
    <HistoryScope>
      <HistoryStatistics
        games={data.games.filter(game => !data.preferences.hidePrivateByDefault || !game.private)}
      />
      <div className="history-filters">
        <label>
          Buscar
          <input
            value={query}
            onChange={event => setQuery(event.target.value)}
            placeholder="Buscar en el historial"
          />
        </label>
        <label>
          Estado
          <select value={status} onChange={event => setStatus(event.target.value)}>
            <option value="">Todos</option>
            {[
              ...new Set(data.games.flatMap(game => game.playthroughs.map(play => play.status))),
            ].map(value => (
              <option key={value} value={value}>
                {activityStatusLabel(value, terms)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {capitalizeTerm(terms.resource)}
          <select value={device} onChange={event => setDevice(event.target.value)}>
            <option value="">Todos</option>
            {data.platforms.map(item => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <output>
        {rows.length} {terms.journeys}
      </output>
      <section className="history-mobile" aria-label="Historial cronológico">
        {rows.map(({ game, play }) => (
          <article key={play.id} className="history-entry">
            <div className="history-entry-top">
              <small>{formatDate(play.finishedAt ?? play.startedAt)}</small>
              <StatusChip tone={statusClass(play.status)}>
                {activityStatusLabel(play.status, terms)}
              </StatusChip>
            </div>
            <h3>{game.title}</h3>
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
              <th>{capitalizeTerm(terms.variant)}</th>
              <th>Estado</th>
              <th>{capitalizeTerm(terms.resource)}</th>
              <th>Final</th>
              <th>Notas</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map(({ game, play }) => {
              const copy = game.copies.find(item => item.id === play.copyId);
              return (
                <tr key={play.id}>
                  <td>
                    <button
                      type="button"
                      className="table-link"
                      onClick={() => onSelectGame(game.id)}
                    >
                      {game.title}
                    </button>
                  </td>
                  <td>#{play.number}</td>
                  <td>
                    {game.contents.find(content => content.id === play.contentId)?.title ??
                      play.contentTitle ??
                      "Principal"}
                  </td>
                  <td>
                    {play.platform || copy?.library || UNKNOWN_LABEL}
                    {copy && ` · ${copy.ownership}`}
                  </td>
                  <td>
                    <StatusChip tone={statusClass(play.status)}>
                      {activityStatusLabel(play.status, terms)}
                    </StatusChip>
                  </td>
                  <td>{play.device || UNKNOWN_LABEL}</td>
                  <td>{formatDate(play.finishedAt)}</td>
                  <td>{play.notes || "—"}</td>
                  <td>
                    <Button size="compact" onClick={() => onSelectGame(game.id)}>
                      Editar
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </HistoryScope>
  );
}
