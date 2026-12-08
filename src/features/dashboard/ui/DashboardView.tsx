import type {
  AppView,
  QuestData,
  AppPreferences,
  DashboardModule,
} from "../../../shared/kernel/quest";
import { visibleActivityLog, visibleActivity } from "../../../shared/kernel/privacy";
import { DashboardModulePicker } from "./DashboardModulePicker";
import { PeriodGoalsSummary } from "./PeriodGoalsSummary";
import { DASHBOARD_MODULES } from "../../../shared/kernel/activityTools";
import { Button, Eyebrow, SectionHeading, Stack } from "../../../shared/ui";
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
  onPreferencesChange,
  ...actions
}: {
  data: QuestData;
  onOpenView: (view: AppView) => void;
  onPreferencesChange?: (patch: Partial<AppPreferences>, message: string) => void;
  onActivate: (gameId: string) => void;
  onMoveRecommendation: (gameId: string, target: RecommendationMoveTarget) => void;
} & MissionActions) {
  const terms = useVocabulary();
  const modules = data.preferences.dashboardModules ?? DASHBOARD_MODULES;
  const visible = (module: DashboardModule) => modules.includes(module);
  const games = data.games.filter(game =>
    visibleActivity(game, !data.preferences.hidePrivateByDefault)
  );
  const visibleIds = new Set(games.map(game => game.id));
  const missions = activeMissions(data).filter(mission => visibleIds.has(mission.gameId));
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
      <Stack $space="xl">
        {onPreferencesChange && (
          <DashboardModulePicker
            modules={modules}
            onChange={next =>
              onPreferencesChange({ dashboardModules: next }, "Inicio personalizado.")
            }
          />
        )}
        {visible("metrics") && (
          <section className="metric-grid" aria-label="Resumen">
            <Metric
              label={capitalizeTerm(terms.activities)}
              value={games.length}
              note={`${games.reduce((sum, game) => sum + game.copies.length, 0)} ${terms.variants}`}
            />
            <Metric
              label={capitalizeTerm(terms.missions)}
              value={missions.length}
              note="Objetivos activos en seguimiento"
            />
            <Metric label="Terminados" value={finished} note={`${completionRate}% del catálogo`} />
            <Metric
              label={capitalizeTerm(terms.repetitions)}
              value={games.reduce((sum, game) => sum + game.progress.replays, 0)}
              note="Total registrado"
            />
          </section>
        )}

        {visible("metrics") && <PeriodGoalsSummary data={data} />}

        {visible("missions") && (
          <section>
            <SectionHeading>
              <div>
                <Eyebrow>ROTACIÓN ACTUAL</Eyebrow>
                <h2>Misiones activas</h2>
              </div>
              <Button variant="text" onClick={() => onOpenView("schedule")}>
                Ver calendario →
              </Button>
            </SectionHeading>
            <div className="active-grid">
              {missions.map(mission => (
                <MissionCard key={mission.id} data={data} mission={mission} {...actions} />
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
            <SectionHeading>
              <div>
                <Eyebrow>AGENDA</Eyebrow>
                <h2>Plan de hoy</h2>
              </div>
              <Button variant="text" onClick={() => onOpenView("schedule")}>
                Ver plan
              </Button>
            </SectionHeading>
            <div className="platform-stack">
              {todaySessions.map(({ mission, game, slotId, label, duration }) => (
                <article className="platform-row" key={`${mission.id}-${slotId}`}>
                  <div>
                    <strong>{game.title}</strong>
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
        <section className="two-column">
          {visible("rotation") && (
            <div>
              <SectionHeading>
                <div>
                  <Eyebrow>CAMINO SUGERIDO</Eyebrow>
                  <h2>Próximos {data.preferences.queueDisplayCount}</h2>
                </div>
                <Button variant="text" onClick={() => onOpenView("queue")}>
                  Lista completa →
                </Button>
              </SectionHeading>
              <ol className="quest-list">
                {rotationPlan.candidates.map((candidate, index) => (
                  <RotationRecommendationItem
                    key={candidate.game.id}
                    data={data}
                    candidate={candidate}
                    suggestionPosition={index + 1}
                    onActivate={onActivate}
                    onMove={onMoveRecommendation}
                  />
                ))}
              </ol>
            </div>
          )}
          <Stack>
            {visible("resources") && (
              <div>
                <SectionHeading>
                  <div>
                    <Eyebrow>BALANCE</Eyebrow>
                    <h2>{capitalizeTerm(terms.resources)}</h2>
                  </div>
                  <Button variant="text" onClick={() => onOpenView("platforms")}>
                    Detalles →
                  </Button>
                </SectionHeading>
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
                          <strong>{platform.name}</strong>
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
                <SectionHeading>
                  <div>
                    <Eyebrow>BITÁCORA</Eyebrow>
                    <h2>Actividad reciente</h2>
                  </div>
                </SectionHeading>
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
        </section>
      </Stack>
    </DashboardScope>
  );
}
