import { useState } from "react";
import type { QuestData,QueueFilters,RotationWeights } from "../../../shared/kernel/quest";
import { DEFAULT_ROTATION_WEIGHTS,normalizeRotationWeights,ROTATION_FACTORS,ROTATION_LABELS,localDateKey } from "../../../shared/kernel/rotationPreferences";
import { Button,CardSurface,FormGrid } from "../../../shared/ui";
import { buildRotationPlan } from "../domain/rotation";
import { filteredQueue } from "../domain/queueFilters";
import { QueueFiltersPanel } from "./QueueFiltersPanel";
export function RotationSimulator({data,filters,onSave}:{data:QuestData;filters:QueueFilters;onSave?(weights:RotationWeights):void}){
 const [weights,setWeights]=useState(()=>normalizeRotationWeights(data.preferences.rotationWeights));
 const [date,setDate]=useState(localDateKey);
 const [temporary,setTemporary]=useState(filters);
 const [open,setOpen]=useState(false);
 const plan=(day:string,selected:QueueFilters,weights?:RotationWeights)=>buildRotationPlan(data,{referenceDate:new Date(day+"T23:59:59"),weights,eligibleIds:new Set(filteredQueue(data,selected,day).map(item=>item.gameId)),limit:data.preferences.queueDisplayCount});
 const current=open?plan(localDateKey(),filters):null;
 const simulation=open?plan(date||localDateKey(),temporary,weights):null;
 return <CardSurface><Button aria-expanded={open} onClick={()=>setOpen(!open)}>Simular y ajustar rotación</Button>{open&&<>
 <p>Multiplicadores de 0 a 3. 1 conserva la puntuación original. La simulación no modifica la lista ni las preferencias hasta guardar pesos. La fecha proyecta disponibilidad y deuda con el historial actual, no predice futuras terminaciones.</p>
 <FormGrid>{ROTATION_FACTORS.map(key=><label key={key}>{ROTATION_LABELS[key]}<input type="number" min="0" max="3" step="0.1" value={weights[key]} onChange={e=>setWeights(normalizeRotationWeights({...weights,[key]:Number(e.target.value)}))}/></label>)}
 <label>Fecha de simulación<input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label></FormGrid>
 <Button onClick={()=>setWeights({...DEFAULT_ROTATION_WEIGHTS})}>Restablecer pesos</Button>{" "}<Button onClick={()=>{setTemporary(filters);setDate(localDateKey());setWeights(normalizeRotationWeights(data.preferences.rotationWeights));}}>Descartar simulación</Button>
 {onSave&&<Button variant="primary" onClick={()=>onSave(weights)}>Guardar pesos</Button>}
 <h3>Filtros temporales de simulación</h3><QueueFiltersPanel data={data} filters={temporary} onChange={setTemporary}/>
 <FormGrid><section><h3>Ranking actual</h3><ol>{current?.candidates.map(c=><li key={c.game.id}>{c.game.title} · {c.score.toFixed(2)}</li>)}</ol></section><section><h3>Ranking simulado</h3><ol>{simulation?.candidates.map(c=><li key={c.game.id}>{c.game.title} · {c.score.toFixed(2)}</li>)}</ol></section></FormGrid>
 </>}</CardSurface>;
}
