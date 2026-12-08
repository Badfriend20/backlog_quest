import type { Activity,QuestData,QueueFilters } from "../../../shared/kernel/quest";
import { sortedQueue,normalize,gameSearchText,unresolvedDependencies,copyDeviceIds,resolveCopyPlatform } from "../../../shared/kernel/questSelectors";
import { localDateKey } from "../../../shared/kernel/rotationPreferences";
function matchesAccess(data:QuestData,game:Activity,filters:QueueFilters){
 return (!filters.channel&&!filters.resource)||game.copies.some(copy=>(!filters.channel||resolveCopyPlatform(data.catalogs.platforms,copy.platformId,copy.library)?.id===filters.channel)&&(!filters.resource||copyDeviceIds(data,copy).includes(filters.resource)));
}
export function filteredQueue(data:QuestData,filters:QueueFilters,day=localDateKey()){
 const games=new Map(data.games.map(game=>[game.id,game]));
 return sortedQueue(data).filter(item=>{
  const game=games.get(item.gameId);if(!game||(!filters.showPrivate&&game.private)||(!filters.showArchived&&game.archived))return false;
  if(filters.query&&!gameSearchText(game).includes(normalize(filters.query)))return false;
  if(filters.state&&item.state!==filters.state)return false;
  if(filters.priority&&game.priority!==filters.priority)return false;
  if(filters.tag&&!game.tags.includes(filters.tag))return false;
  if(!matchesAccess(data,game,filters))return false;
  const blocked=unresolvedDependencies(data,game).length>0;
  if(filters.dependency==="blocked"&&!blocked||filters.dependency==="ready"&&blocked)return false;
  const future=[item.availableFrom,game.availableFrom].some(date=>date&&date>day);
  return filters.availability==="all"|| (filters.availability==="future"?future:!future);
 });
}
