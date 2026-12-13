import type { QuestData, Mission } from "../../../shared/kernel/quest";
import {
  copyDeviceLabel,
  crossCopyProgressLabel,
  deviceName,
  missionLinkState,
  statusClass,
} from "../../../shared/kernel/questSelectors";
import {
  Button,
  EntityThumbnail,
  CardActions,
  CardTopline,
  ChipList,
  GameCard,
  PrioritySelectChip,
} from "../../../shared/ui";
import { TooltipChip } from "./TooltipChip";
import type { MissionActions } from "./MissionActions";
import { MissionActionMenu } from "./MissionActionMenu";
import { MissionLinkActions } from "./MissionLinkActions";
import { MissionsScope } from "./MissionsStyles";
import { activityStatusLabel, useVocabulary } from "../../../shared/vocabulary";

export function MissionCard({
  data,
  mission,
  dashboard = false,
  ...actions
}: { data: QuestData; mission: Mission; dashboard?: boolean } & MissionActions) {
  const terms = useVocabulary();
  const game = data.games.find(item => item.id === mission.gameId);
  if (!game) return null;
  const activeCopy = game.copies.find(copy => copy.id === mission.copyId);
  const statusInfo = data.catalogs.statuses.find(item => item.label === game.status);
  const links = missionLinkState(data, mission);
  return (
    <MissionsScope>
      <GameCard
        className={dashboard ? "dashboard-mission-card" : undefined}
        $featured
        $warning={!links.complete}
      >
        <CardTopline>
          <TooltipChip
            enabled={data.preferences.showTooltips}
            tone={statusClass(game.status)}
            tooltip={statusInfo?.description ?? game.status}
          >
            {activityStatusLabel(game.status, terms)}
          </TooltipChip>
          <PrioritySelectChip
            value={game.priority}
            options={data.catalogs.priorities}
            onChange={priority => actions.onChangePriority(game.id, priority)}
          />
        </CardTopline>
        <h3>
          <EntityThumbnail src={game.cover} size="large" eager={dashboard} label={game.title} />
        </h3>
        <div className="mission-content-line">
          <span>{mission.contentTitle}</span>
        </div>
        <MissionLinkActions
          hasContent={links.hasContent}
          hasCopy={links.hasCopy}
          hasPlaythrough={links.hasPlaythrough}
          canCreatePlaythrough={game.copies.length > 0 && game.contents.length > 0}
          onManageContents={() => actions.onManageContentsForMission(mission.id)}
          onAddCopy={() => actions.onAddCopyForMission(mission.id)}
          onAddPlaythrough={() => actions.onAddPlaythroughForMission(mission.id)}
        />
        <p>
          {game.progress.chapter
            ? `Punto actual: ${game.progress.chapter}`
            : mission.notes || game.notes || "Sin nota de progreso."}
        </p>
        <div className="active-version">
          <span>En uso</span>
          <strong>
            <EntityThumbnail
              src={data.platforms.find(item => item.id === mission.activeDeviceId)?.cover}
              kind="resource"
              size="tiny"
            />{" "}
            {activeCopy?.library ?? "Modalidad por confirmar"} ·{" "}
            {mission.activeDeviceId
              ? deviceName(data, mission.activeDeviceId)
              : mission.activeDevice}
          </strong>
        </div>
        <ChipList className="all-copies">
          {game.copies.map(copy => {
            const isActive = copy.id === mission.copyId;
            return (
              <TooltipChip
                key={copy.id}
                enabled={data.preferences.showTooltips}
                className={isActive ? "copy-chip active-copy" : "copy-chip"}
                tooltip={`${copy.ownership}. Progreso entre modalidades: ${crossCopyProgressLabel(copy.crossCopyProgress)}. ${copy.notes || ""}`}
              >
                {copy.library} · {copyDeviceLabel(data, copy)}
                {isActive ? " · EN USO" : ""}
              </TooltipChip>
            );
          })}
        </ChipList>
        <CardActions>
          <Button variant="primary" size="compact" onClick={() => actions.onFinish(mission.id)}>
            Terminar
          </Button>
          <Button size="compact" onClick={() => actions.onDefer(mission.id)}>
            Aplazar
          </Button>
          <Button size="compact" onClick={() => actions.onEditMission(mission.id)}>
            Editar misión
          </Button>
          <MissionActionMenu
            missionId={mission.id}
            gameId={game.id}
            actions={actions}
            dashboard={dashboard}
          />
        </CardActions>
      </GameCard>
    </MissionsScope>
  );
}
