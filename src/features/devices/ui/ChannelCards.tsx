import type { QuestData } from "../../../shared/kernel/quest";
import {
  resolveCopyPlatform,
  formatDate,
  compatibleResourceIds,
} from "../../../shared/kernel/questSelectors";
import { Button, CardSurface, CardTopline, EntityThumbnail, StatusChip } from "../../../shared/ui";
import { useVocabulary, capitalizeTerm } from "../../../shared/vocabulary";
import { lastCatalogUse, visibleCatalogGames } from "../domain/catalogUsage";
export function ChannelCards({
  data,
  query,
  activeOnly,
  onOpenCollection,
}: {
  data: QuestData;
  query: string;
  activeOnly: boolean;
  onOpenCollection?(filter: { channel?: string; resource?: string }): void;
}) {
  const terms = useVocabulary();
  const games = visibleCatalogGames(data);
  return (
    <section>
      <h2>{capitalizeTerm(terms.channels)}</h2>
      <div className="platform-grid">
        {data.catalogs.platforms
          .filter(
            c => (!activeOnly || c.active) && c.name.toLowerCase().includes(query.toLowerCase())
          )
          .map(channel => {
            const related = games.filter(game =>
              game.copies.some(
                copy =>
                  resolveCopyPlatform(data.catalogs.platforms, copy.platformId, copy.library)
                    ?.id === channel.id
              )
            );
            const active = data.missions.filter(
              m =>
                m.status === "active" &&
                related.some(
                  game =>
                    game.id === m.gameId &&
                    game.copies.some(
                      copy =>
                        copy.id === m.copyId &&
                        resolveCopyPlatform(data.catalogs.platforms, copy.platformId, copy.library)
                          ?.id === channel.id
                    )
                )
            ).length;
            const resources = compatibleResourceIds(data, channel.id).length;
            return (
              <CardSurface key={channel.id} className="platform-card">
                <CardTopline>
                  <EntityThumbnail src={channel.cover} kind="channel" />
                  <StatusChip tone={channel.active ? "status-green" : "status-purple"}>
                    {channel.active ? "Activo" : "Inactivo"}
                  </StatusChip>
                </CardTopline>
                <h3>{channel.name}</h3>
                <p>
                  {related.length} {related.length === 1 ? terms.activity : terms.activities} ·{" "}
                  {active} misiones activas · {resources} {terms.resources} compatibles
                </p>
                <small>
                  Último uso registrado:{" "}
                  {formatDate(lastCatalogUse(data, "channel", channel.id, channel.name))}
                </small>
                {onOpenCollection && (
                  <Button onClick={() => onOpenCollection({ channel: channel.id })}>
                    Ver {terms.activities} de {channel.name}
                  </Button>
                )}
              </CardSurface>
            );
          })}
      </div>
    </section>
  );
}
