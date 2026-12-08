import type { QuestData } from "./quest";
import { sortedQueue } from "./questSelectors";
export function moveQueueGroup(data:QuestData,ids:string[],target:"start"|"end"):QuestData{
 const ordered=sortedQueue(data);const selected=new Set(ids);
 const movable=ordered.filter(item=>!item.pinned&&item.state!=="active");
 const group=movable.filter(item=>selected.has(item.gameId));
 if(!group.length)return data;
 const other=movable.filter(item=>!selected.has(item.gameId));
 const next=target==="start"?[...group,...other]:[...other,...group];let index=0;
 const queue=ordered.map(item=>item.pinned||item.state==="active"?item:{...next[index++],position:item.position});
 const before=new Map(ordered.map(item=>[item.gameId,item.position]));
 const after=new Map(queue.map(item=>[item.gameId,item.position]));
 // Reject newly inverted dependency order; preserve pre-existing manual exceptions.
 for(const game of data.games)for(const dep of game.dependencies){
  const a=before.get(game.id),b=before.get(dep),c=after.get(game.id),d=after.get(dep);
  if(a!==undefined&&b!==undefined&&c!==undefined&&d!==undefined&&b<a&&d>c)return data;
 }
 if(queue.every((item,i)=>item.gameId===ordered[i].gameId))return data;
 return {...data,queue,meta:{...data.meta,updatedAt:new Date().toISOString()}};
}
