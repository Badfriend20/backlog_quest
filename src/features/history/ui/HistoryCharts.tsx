import { useState } from "react";
import type { Activity } from "../../../shared/kernel/quest";
import { CardSurface } from "../../../shared/ui";
import styled from "styled-components";
const Bars = styled.div`
  display:grid;gap:10px;
  .bar-row {display:grid;grid-template-columns: 74px 1fr 54px;gap:8px;align-items:center;}
  .track {height:12px;background:var(--panel-2);border-radius:8px;overflow:hidden;}
  .fill {height:100%;background:var(--purple);border-radius:8px;transition:width 220ms ease;}
`;
export function HistoryCharts({ games }: { games: Activity[] }) {
  const [metric,setMetric] = useState<"closed"|"minutes">("closed");
  const months = Array.from({length:12},(_,i) => {const date=new Date();date.setDate(1);date.setMonth(date.getMonth()-11+i);return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}`;});
  const counts = new Map(months.map(month=>[month,0]));
  for (const game of games) {
    if (metric==="closed") {
      for (const play of game.playthroughs) {const month=play.finishedAt?.slice(0,7);if(month && counts.has(month)) counts.set(month,(counts.get(month)??0)+1);}
    } else {
      for(const session of game.sessions??[]) {const month=session.date.slice(0,7);if(counts.has(month))counts.set(month,(counts.get(month)??0)+session.minutes);}
    }
  }
  const max=Math.max(1,...counts.values());
  return <CardSurface><h3>Últimos 12 meses</h3><label>Métrica<select value={metric} onChange={event=>setMetric(event.target.value==="minutes"?"minutes":"closed")}><option value="closed">Recorridos cerrados</option><option value="minutes">Minutos registrados</option></select></label><Bars>{[...counts].map(([month,count])=><div key={month} className="bar-row"><span>{month}</span><div className="track" aria-hidden="true"><div className="fill" style={{width:`${count/max*100}%`}}/></div><strong>{count}</strong></div>)}</Bars><small>{metric==="minutes"?"Solo sesiones realmente registradas.":"Incluye recorridos con fecha de cierre, independientemente del resultado."}</small></CardSurface>;
}
