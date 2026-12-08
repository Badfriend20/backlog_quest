import { useState } from "react";
import type { ActivityBulkPatch } from "../../../shared/kernel/activityTools";
import type { QuestData } from "../../../shared/kernel/quest";
import { Button,Eyebrow,LibraryGrid,SegmentedControl,SectionHeading,Stack } from "../../../shared/ui";
import { useVocabulary } from "../../../shared/vocabulary";
import { GamesScope } from "./GamesStyles";
import { BulkActivityActions } from "./BulkActivityActions";
import { LibraryActivityCard } from "./LibraryActivityCard";
import { LibraryFiltersPanel } from "./LibraryFiltersPanel";
import { useLibraryFilters } from "./useLibraryFilters";
export function LibraryView({
  data,
  onSelectGame,
  onCreateGame,
  onActivate,
  onChangePriority,
  onBulkEdit,
}: {
  data: QuestData;
  onSelectGame: (id: string) => void;
  onCreateGame: () => void;
  onActivate: (id: string) => void;
  onChangePriority: (id: string, priority: string) => void;
  onBulkEdit?: (ids:string[],patch:ActivityBulkPatch)=>void;
}) {
  const terms = useVocabulary();

 const filters=useLibraryFilters(data);
 const {filtered,layout,setLayout}=filters;
 const [selection,setSelection]=useState<string[]|null>(null);
 const [page,setPage]=useState(1);
 const visibleIds=new Set(filtered.map(g=>g.id));
 const selected=selection===null?null:selection.filter(id=>visibleIds.has(id));
 const activeIds=new Set(data.missions.filter(m=>m.status==="active").map(m=>m.gameId));
 const pageSize=60;
 const pages=Math.max(1,Math.ceil(filtered.length/pageSize));
 const currentPage=Math.min(page,pages);
 const pageItems=filtered.slice((currentPage-1)*pageSize,currentPage*pageSize);
 function toggle(id:string,checked:boolean){setSelection(checked?[...new Set([...(selected??[]),id])]:(selected??[]).filter(value=>value!==id));}
 return <GamesScope><Stack>
 <LibraryFiltersPanel data={data} filters={filters}/>
 <div className="library-tools"><SegmentedControl<"grid"|"list"> label="Distribución de colección" value={layout} options={[{value:"grid",label:"Cuadrícula"},{value:"list",label:"Lista"}]} onChange={setLayout}/></div>
 <SectionHeading><div><Eyebrow>CATÁLOGO</Eyebrow><h2>{filtered.length} resultados</h2></div><Button variant="primary" onClick={onCreateGame}>+ Agregar {terms.activity}</Button></SectionHeading>
 {onBulkEdit&&<BulkActivityActions data={data} visibleIds={pageItems.map(g=>g.id)} selection={selected} setSelection={setSelection} onApply={onBulkEdit}/>}
 {!filtered.length&&<output>No hay resultados. Prueba otros filtros o agrega una actividad.</output>}
 <LibraryGrid className={layout==="list"?"library-list-mode":undefined}>
 {pageItems.map(game=><LibraryActivityCard key={game.id} game={game} data={data} active={activeIds.has(game.id)} selected={selected===null?null:selected.includes(game.id)} onToggle={toggle} onSelectGame={onSelectGame} onActivate={onActivate} onChangePriority={onChangePriority}/>)}
 </LibraryGrid>
 {pages>1&&<nav aria-label="Páginas de colección" className="library-tools"><Button disabled={currentPage===1} onClick={()=>setPage(currentPage-1)}>Anterior</Button><span>Página {currentPage} de {pages}</span><Button disabled={currentPage===pages} onClick={()=>setPage(currentPage+1)}>Siguiente</Button></nav>}
 </Stack></GamesScope>;
}
