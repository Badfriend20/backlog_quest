import type { ExecutionContext } from "../../../shared/kernel/journeyModel";
import type { AppView, QuestData, DashboardModule } from "../../../shared/kernel/quest";
import { visibleActivityLog, visibleActivity } from "../../../shared/kernel/privacy";
import { PeriodGoalsSummary } from "./PeriodGoalsSummary";
import { DASHBOARD_MODULES } from "../../../shared/kernel/activityTools";
import { Button, EntityThumbnail, Icon, Stack, useReorderAnimation } from "../../../shared/ui";
import {
  activeMissions,
  formatDateTime,
  generateSchedule,
  normalize,
} from "../../../shared/kernel/questSelectors";
import { MissionCard, type MissionActions } from "../../missions";
import {
  buildRotationPlan,
  RotationRecommendationItem,
  type RecommendationMoveTarget,
} from "../../queue";
import { EmptyCard } from "./EmptyCard";
import { Metric } from "./Metric";
import { DashboardScope } from "./DashboardStyles";
import { capitalizeTerm, useVocabulary } from "../../../shared/vocabulary";

export function DashboardView({
  data,
  onOpenView,
  onActivate,
  onMoveRecommendation,
  ...actions
}: {
  data: QuestData;
  onOpenView: (view: AppView) => void;
  onActivate: (gameId: string, context?: ExecutionContext) => void;
  onMoveRecommendation: (gameId: string, target: RecommendationMoveTarget) => void;
} & MissionActions) {
  const terms = useVocabulary();
  const recommendationList = useReorderAnimation<HTMLOListElement>();
  const modules = data.preferences.dashboardModules ?? DASHBOARD_MODULES;
  const visible = (module: DashboardModule) => modules.includes(module);
  const games = data.games.filter(game =>
    visibleActivity(game, !data.preferences.hidePrivateByDefault)
  );
  const visibleIds = new Set(games.map(game => game.id));
  const missions = activeMissions(data, true).filter(mission => visibleIds.has(mission.gameId));
  const today = new Date();
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  const todayPlan = generateSchedule(data).find(item => item.date === todayKey);
  const todaySessions =
    todayPlan?.missions.filter(
      item => !item.game.private || !data.preferences.hidePrivateByDefault
    ) ?? [];
  const finished = games.filter(game => ["Terminado", "Completado"].includes(game.status)).length;
  const completionRate = Math.round((finished / Math.max(1, games.length)) * 100);
  const rotationPlan = buildRotationPlan(data, {
    limit: data.preferences.queueDisplayCount,
  });

  return (
    <DashboardScope>
      <div className="dashboard-layout">
        {visible("metrics") && (
          <section className="metric-grid" aria-label="Resumen">
            <Metric
              icon="library"
              label={capitalizeTerm(terms.activities)}
              value={games.length}
              note={`${games.reduce((sum, game) => sum + game.copies.length, 0)} ${terms.variants}`}
            />
            <Metric
              icon="target"
              label={capitalizeTerm(terms.missions)}
              value={missions.length}
              note="En seguimiento"
            />
            <Metric
              icon="check"
              label="Terminados"
              value={finished}
              note={`${completionRate}% del catálogo`}
              progress={completionRate}
            />
            <Metric
              icon="repeat"
              label={capitalizeTerm(terms.repetitions)}
              value={games.reduce((sum, game) => sum + game.progress.replays, 0)}
              note="Total registrado"
            />
          </section>
        )}

        {visible("metrics") && <PeriodGoalsSummary data={data} />}

        {visible("missions") && (
          <section>
            <div className="dashboard-section-heading">
              <div>
                <h2>Misiones y planes</h2>
              </div>
              <Button variant="text" onClick={() => onOpenView("schedule")}>
                Calendario <Icon name="right" size={16} />
              </Button>
            </div>
            <div className="active-grid">
              {missions.map(mission => (
                <MissionCard
                  key={mission.id}
                  data={data}
                  mission={mission}
                  dashboard
                  {...actions}
                />
              ))}
              {!missions.length && (
                <EmptyCard
                  title={`No hay ${terms.missions} activas`}
                  text={`Activa una ${terms.activity} desde la lista y elige su ${terms.variant}, ${terms.resource} y franja.`}
                  action="Abrir lista"
                  onAction={() => onOpenView("queue")}
                />
              )}
            </div>
          </section>
        )}

        {visible("today") && (
          <section>
            <div className="dashboard-section-heading">
              <div>
                <h2>Plan de hoy</h2>
              </div>
              <Button variant="text" onClick={() => onOpenView("schedule")}>
                Ver plan
              </Button>
            </div>
            <div className="platform-stack">
              {todaySessions.map(({ mission, game, slotId, label, duration }) => (
                <article className="platform-row" key={`${mission.id}-${slotId}`}>
                  <div>
                    <strong>
                      <EntityThumbnail src={game.cover} label={game.title} />
                    </strong>
                    <small>
                      {label} · {duration}
                    </small>
                  </div>
                  <Button size="compact" onClick={() => actions.onEditMission(mission.id)}>
                    Ver misión
                  </Button>
                </article>
              ))}
              {!todaySessions.length && <p>Sin sesiones programadas para hoy.</p>}
            </div>
          </section>
        )}
        {(visible("rotation") || visible("resources") || visible("log")) && (
          <section
            className="two-column"
            data-single={!visible("rotation") || (!visible("resources") && !visible("log"))}
          >
            {visible("rotation") && (
              <div>
                <div className="dashboard-section-heading">
                  <div>
                    <h2>Próximos {data.preferences.queueDisplayCount}</h2>
                  </div>
                  <Button variant="text" onClick={() => onOpenView("queue")}>
                    Ver lista <Icon name="right" size={16} />
                  </Button>
                </div>
                <ol className="quest-list" ref={recommendationList}>
                  {rotationPlan.candidates.map((candidate, index) => (
                    <RotationRecommendationItem
                      key={candidate.game.id}
                      data={data}
                      candidate={candidate}
                      suggestionPosition={index + 1}
                      dashboard
                      onActivate={onActivate}
                      onChangePriority={actions.onChangePriority}
                      onMove={onMoveRecommendation}
                    />
                  ))}
                </ol>
                {!rotationPlan.candidates.length && (
                  <p className="dashboard-empty">No hay sugerencias disponibles.</p>
                )}
              </div>
            )}
            {(visible("resources") || visible("log")) && (
              <Stack>
                {visible("resources") && (
                  <div>
                    <div className="dashboard-section-heading">
                      <div>
                        <h2>{capitalizeTerm(terms.resources)}</h2>
                      </div>
                      <Button variant="text" onClick={() => onOpenView("platforms")}>
                        Detalles <Icon name="right" size={16} />
                      </Button>
                    </div>
                    <div className="platform-stack">
                      {data.platforms.map(platform => {
                        const platformMissions = missions.filter(
                          mission =>
                            mission.activeDeviceId === platform.id ||
                            (!mission.activeDeviceId &&
                              normalize(mission.activeDevice).includes(
                                normalize(platform.name.split(" / ")[0])
                              ))
                        );
                        const activeCount = platformMissions.length;
                        const activeTitle = data.games.find(
                          game => game.id === platformMissions[0]?.gameId
                        )?.title;
                        let summary = platform.notes || "Sin misión activa";
                        if (activeCount === 1) summary = activeTitle ?? "1 misión activa";
                        if (activeCount > 1) summary = `${activeCount} misiones activas`;
                        return (
                          <article className="platform-row" key={platform.id}>
                            <div>
                              <strong>
                                <EntityThumbnail
                                  src={platform.cover}
                                  kind="resource"
                                  label={platform.name}
                                />
                              </strong>
                              <small>{summary}</small>
                            </div>
                            <span className="count-badge">{activeCount}</span>
                          </article>
                        );
                      })}
                    </div>
                  </div>
                )}
                {visible("log") && (
                  <div>
                    <div className="dashboard-section-heading">
                      <div>
                        <h2>Actividad reciente</h2>
                      </div>
                    </div>
                    <div className="activity-list">
                      {visibleActivityLog(data)
                        .slice(0, 5)
                        .map(item => (
                          <article key={item.id}>
                            <span>{formatDateTime(item.at)}</span>
                            <p>{item.description}</p>
                          </article>
                        ))}
                    </div>
                  </div>
                )}
              </Stack>
            )}
          </section>
        )}
      </div>
    </DashboardScope>
  );
}
