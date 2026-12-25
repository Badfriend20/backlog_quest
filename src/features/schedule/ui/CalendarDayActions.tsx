import { useState } from "react";
import type { QuestData } from "../../../shared/kernel/quest";
import type { CalendarChange } from "../../../shared/kernel/calendarOverrides";
import { scheduleLoad } from "../../../shared/kernel/calendarOverrides";
import { generateSchedule, getSlotLabel, formatDate } from "../../../shared/kernel/questSelectors";
import { localDateKey } from "../../../shared/kernel/rotationPreferences";
import { Button, CardSurface, FormGrid } from "../../../shared/ui";
const slots = ["first", "second", "secondary", "flexible"];
export function CalendarDayActions({
  data,
  date,
  onChange,
  onRemove,
}: {
  data: QuestData;
  date: string;
  onChange(change: CalendarChange): string | undefined;
  onRemove(id: string): string | undefined;
}) {
  const day = generateSchedule(data, new Date(date + "T12:00:00"), 1)[0];
  const sessions = day.missions.filter(
    item => !item.game.private || !data.preferences.hidePrivateByDefault
  );
  const active = data.missions.filter(
    m =>
      ["active", "planned"].includes(m.status) &&
      data.games.some(
        g =>
          g.id === m.gameId && !g.archived && (!g.private || !data.preferences.hidePrivateByDefault)
      )
  );
  const [source, setSource] = useState("");
  const [missionId, setMissionId] = useState(active[0]?.id ?? "");
  const [targetDate, setTargetDate] = useState(date);
  const [slotId, setSlotId] = useState("flexible");
  const [min, setMin] = useState(30);
  const [max, setMax] = useState(60);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const load = scheduleLoad([{ ...day, missions: sessions }]);
  const existing = sessions.find(item => item.mission.id + "|" + item.slotId === source);
  const visibleChanges = data.scheduleOverrides.filter(
    item => item.date === date && active.some(m => m.id === item.missionId)
  );
  function choose(value: string) {
    setSource(value);
    const item = sessions.find(entry => entry.mission.id + "|" + entry.slotId === value);
    if (item) {
      setMissionId(item.mission.id);
      setSlotId(item.slotId);
      setMin(item.durationMin);
      setMax(item.durationMax);
    }
  }
  function submit(action: CalendarChange["action"]) {
    const result = onChange({
      date,
      missionId: existing?.mission.id ?? missionId,
      action,
      sourceSlot: existing?.slotId,
      targetDate: action === "skip" ? date : targetDate,
      slotId: action === "skip" ? (existing?.slotId ?? slotId) : slotId,
      durationMin: min,
      durationMax: max,
      notes,
    });
    setError(result ?? "");
    if (!result) {
      setSource("");
      setTargetDate(date);
    }
  }
  if (date < localDateKey()) return null;
  return (
    <CardSurface>
      <h3>Excepciones del día</h3>
      <p>
        {formatDate(date)} · Carga estimada: {load.min}–{load.max} min. No son minutos registrados.
      </p>
      <FormGrid>
        <label>
          Sesión original
          <select
            aria-label="Sesión original"
            value={source}
            onChange={e => choose(e.target.value)}
          >
            <option value="">Agregar nueva sesión</option>
            {sessions.map(item => (
              <option
                key={item.mission.id + "|" + item.slotId}
                value={item.mission.id + "|" + item.slotId}
              >
                {item.game.title} · {item.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Misión
          <select
            aria-label="Misión de excepción"
            value={existing?.mission.id ?? missionId}
            disabled={Boolean(existing)}
            onChange={e => setMissionId(e.target.value)}
          >
            {active.map(m => (
              <option key={m.id} value={m.id}>
                {data.games.find(g => g.id === m.gameId)?.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Fecha de destino
          <input
            type="date"
            min={localDateKey()}
            value={targetDate}
            onChange={e => setTargetDate(e.target.value)}
          />
        </label>
        <label>
          Franja puntual
          <select
            aria-label="Franja puntual"
            value={slotId}
            onChange={e => setSlotId(e.target.value)}
          >
            {slots.map(id => (
              <option key={id} value={id}>
                {getSlotLabel(data, id)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Minutos mínimos
          <input
            type="number"
            min={10}
            max={600}
            value={min}
            onChange={e => setMin(Number(e.target.value))}
          />
        </label>
        <label>
          Minutos máximos
          <input
            type="number"
            min={min}
            max={600}
            value={max}
            onChange={e => setMax(Number(e.target.value))}
          />
        </label>
        <label className="wide-field">
          Notas de excepción
          <input value={notes} onChange={e => setNotes(e.target.value)} />
        </label>
      </FormGrid>
      {existing ? (
        <>
          <Button onClick={() => submit("skip")}>Omitir solo esta sesión</Button>{" "}
          <Button onClick={() => submit("move")}>Cambiar solo esta sesión</Button>
        </>
      ) : (
        <Button disabled={!missionId} onClick={() => submit("add")}>
          Agregar sesión puntual
        </Button>
      )}
      {error && <p role="alert">{error}</p>}
      {visibleChanges.length > 0 && (
        <>
          <h4>Excepciones guardadas</h4>
          <p>
            Quitar una excepción restaura la regla original; si se movió una sesión, también quita
            su destino.
          </p>
          {visibleChanges.map(item => (
            <div key={item.id}>
              <p>
                {
                  data.games.find(g => g.id === active.find(m => m.id === item.missionId)?.gameId)
                    ?.title
                }{" "}
                · {item.action === "skip" ? "Omitida" : "Agregada"} ·{" "}
                {item.slotId ? getSlotLabel(data, item.slotId) : "Todas las franjas"}
              </p>
              <Button size="compact" onClick={() => setError(onRemove(item.id) ?? "")}>
                Quitar excepción
              </Button>
            </div>
          ))}
        </>
      )}
    </CardSurface>
  );
}
