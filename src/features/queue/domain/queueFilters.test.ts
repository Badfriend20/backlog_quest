import { describe,expect,it } from "vitest";
import { createBacklogFixture } from "../../../shared/testing/backlogFixture";
import { defaultQueueFilters } from "../../../shared/kernel/rotationPreferences";
import { filteredQueue } from "./queueFilters";
describe("filtros de lista",()=>{
 it("combina consulta, etiqueta, prioridad, canal y recurso sin alterar posiciones",()=>{
 const data=createBacklogFixture();const game=data.games[1];game.tags=["prueba"];const copy=game.copies[0];const filters={...defaultQueueFilters(),query:game.title,tag:"prueba",priority:game.priority,channel:copy.platformId!,resource:copy.deviceIds![0]};
 expect(filteredQueue(data,filters).map(i=>i.gameId)).toEqual([game.id]);expect(filteredQueue(data,{...filters,resource:"inexistente"})).toEqual([]);expect(data.queue[1].position).toBe(2);
 });
 it("combina dependencias, disponibilidad y privacidad",()=>{
 const data=createBacklogFixture();const game=data.games[1];game.dependencies=[data.games[0].id];game.availableFrom="2030-01-01";
 const filters={...defaultQueueFilters(),dependency:"blocked" as const,availability:"future" as const};
 expect(filteredQueue(data,filters,"2029-12-31").map(i=>i.gameId)).toEqual([game.id]);
 expect(filteredQueue(data,{...filters,dateFrom:"2030-01-01",dateTo:"2030-01-02"},"2029-12-31")).toHaveLength(1);
 expect(filteredQueue(data,{...filters,dateTo:"2029-12-31"},"2029-12-31")).toHaveLength(0);game.private=true;
 expect(filteredQueue(data,filters,"2029-12-31")).toEqual([]);expect(filteredQueue(data,{...filters,showPrivate:true},"2029-12-31")).toHaveLength(1);
 });
});
