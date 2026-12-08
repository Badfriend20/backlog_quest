// @vitest-environment node
import { describe,expect,it } from "vitest";
import { readFileSync } from "node:fs";
import process from "node:process";
import { normalizeBacklog } from "./migration";
import type { QuestData } from "../../../shared/kernel/quest";
import { inspectIntegrity } from "../../../shared/kernel/integrity";

const privatePath=process.env.BQ_PRIVATE_BACKUP;
describe.skipIf(!privatePath)("migración de respaldo privado (solo local)",()=>{
  it("conserva identificadores, relaciones históricas y posiciones",()=>{
    const raw=JSON.parse(readFileSync(privatePath!,"utf8")) as QuestData;
    const migrated=normalizeBacklog(raw);
    expect(migrated.games.map(game=>game.id)).toEqual(raw.games.map(game=>game.id));
    expect(migrated.games.flatMap(game=>game.copies.map(copy=>copy.id))).toEqual(raw.games.flatMap(game=>game.copies.map(copy=>copy.id)));
    expect(migrated.games.flatMap(game=>game.playthroughs.map(play=>play.id))).toEqual(raw.games.flatMap(game=>game.playthroughs.map(play=>play.id)));
    expect(migrated.missions.map(item=>item.id)).toEqual(raw.missions.map(item=>item.id));
    expect(migrated.queue.map(item=>[item.gameId,item.position])).toEqual([...raw.queue].sort((a,b)=>a.position-b.position).map(item=>[item.gameId,item.position]));
    expect(inspectIntegrity(migrated).filter(issue=>issue.severity==="error")).toEqual([]);
    expect(JSON.parse(JSON.stringify(normalizeBacklog(migrated)))).toEqual(JSON.parse(JSON.stringify(migrated)));
  });
});
