import { useState } from "react";
import type { QuestData } from "../../../shared/kernel/quest";
import { mergeSelectedActivities } from "../../../shared/kernel/selectiveImport";
import { Button, CheckRow } from "../../../shared/ui";

export function SelectiveImport({ current, incoming, onMerge }: { current: QuestData; incoming: QuestData; onMerge(data: QuestData): void }) {
  const [ids, setIds] = useState<string[]>([]);
  const [error, setError] = useState("");
  const options = incoming.games.filter(game => !current.games.some(existing => existing.id === game.id) && !incoming.missions.some(mission => mission.gameId === game.id && mission.status === "active"));
  return <details><summary>Importar solo actividades nuevas ({options.length})</summary>
    <p>Se agregan al final de la lista. No se importan misiones, agenda ni bitácora. Los conflictos bloquean la importación completa.</p>
    <Button onClick={() => setIds(options.map(item => item.id))}>Seleccionar todas</Button>
    <Button onClick={() => setIds([])}>Limpiar selección</Button>
    {options.map(game => <CheckRow key={game.id}><input type="checkbox" checked={ids.includes(game.id)} onChange={event => setIds(previous => event.target.checked ? [...previous, game.id] : previous.filter(id => id !== game.id))}/><span>{game.title}</span></CheckRow>)}
    <Button disabled={!ids.length} onClick={() => { try { onMerge(mergeSelectedActivities(current, incoming, ids)); } catch (reason) { setError(reason instanceof Error ? reason.message : "No se pudo combinar el respaldo."); } }}>Agregar {ids.length} actividades</Button>
    {error && <p role="alert">{error}</p>}
  </details>;
}
