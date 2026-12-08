import type { QuestData } from "../../../shared/kernel/quest";
import type { GeneratedScheduleItem } from "../../../shared/kernel/questSelectors";
import { formatDate,missionLinkState } from "../../../shared/kernel/questSelectors";
import { scheduleLoad } from "../../../shared/kernel/calendarOverrides";
import { Button } from "../../../shared/ui";
import { MissionLinkActions } from "../../missions";
export function ScheduleDayCard({data,day:item,selected,onSelect,onEditMission,onFinish,onManageContentsForMission,onAddCopyForMission,onAddPlaythroughForMission}:{data:QuestData;day:GeneratedScheduleItem;selected:boolean;onSelect():void;onEditMission(id:string):void;onFinish(id:string):void;onManageContentsForMission(id:string):void;onAddCopyForMission(id:string):void;onAddPlaythroughForMission(id:string):void}){
 const load=scheduleLoad([item]);return (<article className="schedule-card" key={item.id}>
                      <div className="schedule-date">
                        <strong>{item.day}</strong>
                        <span>{formatDate(item.date)}</span>
                        <Button size="compact" aria-pressed={selected} onClick={onSelect}>Excepciones</Button>
                        <small>{load.min}–{load.max} min estimados</small>
                      </div>
                      {item.missions.length ? (
                        item.missions.map(({ mission, game, slotId, label, duration,overrideId }) => {
                          const links = missionLinkState(data, mission);
                          return (
                            <article
                              className={
                                links.complete
                                  ? "schedule-mission"
                                  : "schedule-mission mission-alert"
                              }
                              key={`${mission.id}-${slotId}`}
                            >
                              <button
                                type="button"
                                className="schedule-mission-open"
                                onClick={() => onEditMission(mission.id)}
                              >
                                <span>{label}{overrideId?" · Excepción":""}</span>
                                <strong>{game.title}</strong>
                                <small>
                                  {mission.activeDevice} · {duration}
                                </small>
                              </button>
                              <MissionLinkActions
                                hasContent={links.hasContent}
                                hasCopy={links.hasCopy}
                                hasPlaythrough={links.hasPlaythrough}
                                canCreatePlaythrough={
                                  game.copies.length > 0 && game.contents.length > 0
                                }
                                onManageContents={() => onManageContentsForMission(mission.id)}
                                onAddCopy={() => onAddCopyForMission(mission.id)}
                                onAddPlaythrough={() => onAddPlaythroughForMission(mission.id)}
                              />
                              <button
                                type="button"
                                className="schedule-mission-finish"
                                onClick={() => onFinish(mission.id)}
                              >
                                Terminar misión
                              </button>
                            </article>
                          );
                        })
                      ) : (
                        <div className="schedule-rest">
                          <span>Descanso</span>
                          <small>Sin sesiones programadas.</small>
                        </div>
                      )}
                    </article>);
}
