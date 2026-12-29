import { useViewState } from "./view-state";
import { useRef, useState } from "react";
import type { Activity, Agenda, Execution, PeriodGoal, SpaceDocument } from "../domain/model";
import {
  beginningOfWeek,
  addDays,
  agendaConflicts,
  calendar,
  estimateTotals,
  periodValue,
} from "../domain/agenda";
import { defaultWeights } from "../domain/planning";
import { localDay } from "../domain/compatibility";
import { saveAgenda, saveAgendaPreset, saveSlotProfile } from "../application/agenda";
import { savePeriodGoal, savePlanningSettings } from "../application/planning";
import { id } from "../application/commands";
import { Button, Field, Empty } from "./primitives";
import { Check } from "./core-shared";
import type { StageProps } from "./core-shared";
const weekdays = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
const metricNames = {
  minutes: "Minutos reales",
  sessions: "Sesiones registradas",
  completed: "Terminaciones acreditadas",
};
const dateLabel = (d: string) =>
  new Date(d + "T12:00:00").toLocaleDateString("es-MX", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
export function AgendaEditor({
  space,
  activity,
  run,
  onSaved,
  ...props
}: { space: SpaceDocument; activity: Activity; run: Execution; onSaved: () => void } & StageProps) {
  const { busy, commit, error } = props;
  const conflictRef = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState<Agenda>(
      structuredClone(run.agenda ?? { recurrences: [], exceptions: [] })
    ),
    [day, setDay] = useState(1),
    [slot, setSlot] = useState(""),
    [exceptionDay, setExceptionDay] = useState(localDay()),
    [exceptionSlot, setExceptionSlot] = useState(""),
    [exceptionAction, setExceptionAction] = useState<"add" | "skip">("add"),
    [preset, setPreset] = useState(""),
    [selectedPreset, setSelectedPreset] = useState(""),
    [profile, setProfile] = useState(space.settings.planning?.preferredSlotProfileId ?? ""),
    [replace, setReplace] = useState(false),
    [min, setMin] = useState(run.agenda?.estimate?.minMinutes?.toString() ?? ""),
    [max, setMax] = useState(run.agenda?.estimate?.maxMinutes?.toString() ?? "");
  const slots = space.catalogs.slots.filter(x => !x.retired);
  const visibleSlots = slots.filter(
    s =>
      !profile ||
      space.settings.planning?.slotProfiles?.find(p => p.id === profile)?.slotIds.includes(s.id)
  );
  const durationOk =
    (!min && !max) ||
    (+min > 0 && +max >= +min && Number.isInteger(+min) && Number.isInteger(+max));
  const agenda: Agenda = { ...draft };
  if (min && max) agenda.estimate = { minMinutes: Number(min), maxMinutes: Number(max) };
  else delete agenda.estimate;
  const conflicts = run.state === "paused" ? [] : agendaConflicts(space, run.id, agenda);
  const invalidSlot = [...draft.recurrences, ...draft.exceptions].some(
    x => !slots.some(s => s.id === x.slotId)
  );
  const slotName = (sid: string) =>
    space.catalogs.slots.find(s => s.id === sid)?.name ?? "Franja retirada";
  const update = (p: Partial<Agenda>) => {
    setDraft(x => ({ ...x, ...p }));
    setReplace(false);
  };
  const valid = durationOk && !invalidSlot && (!conflicts.length || replace);
  return (
    <form
      onSubmit={async e => {
        e.preventDefault();
        if (
          valid &&
          (await commit(
            w =>
              saveAgenda(
                w,
                activity.id,
                run.id,
                agenda,
                replace ? conflicts.map(c => c.run.id) : []
              ),
            "Agenda guardada."
          ))
        )
          onSaved();
      }}
    >
      <p>La agenda es opcional. No registra sesiones ni cambia el historial.</p>
      {!slots.length && (
        <p role="status">
          Crea franjas desde Más → Administrar catálogos → Franjas. También puedes conservar este
          plan sin horario.
        </p>
      )}
      {!!space.settings.presets?.agendas?.length && (
        <Field label="Cargar plantilla de agenda">
          <select
            value={selectedPreset}
            onChange={e => {
              setSelectedPreset(e.target.value);
              const template = space.settings.presets?.agendas?.find(p => p.id === e.target.value);
              const a = template?.agenda;
              if (template) setPreset(template.name);
              if (a) {
                setDraft(structuredClone(a));
                setMin(a.estimate?.minMinutes?.toString() ?? "");
                setMax(a.estimate?.maxMinutes?.toString() ?? "");
                setReplace(false);
              }
            }}
          >
            <option value="">Sin plantilla</option>
            {space.settings.presets.agendas.map(p => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </Field>
      )}
      {!!space.settings.planning?.slotProfiles?.length && (
        <Field label="Perfil de franjas">
          <select
            value={profile}
            onChange={e => {
              setProfile(e.target.value);
              setSlot("");
              setExceptionSlot("");
            }}
          >
            <option value="">Todas las franjas</option>
            {space.settings.planning.slotProfiles.map(p => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </Field>
      )}
      <Field label="No antes de">
        <input
          type="date"
          value={draft.notBefore ?? ""}
          onChange={e => {
            const next = { ...draft };
            if (e.target.value) next.notBefore = e.target.value;
            else delete next.notBefore;
            setDraft(next);
            setReplace(false);
          }}
        />
      </Field>
      <h3>Recurrencias</h3>
      {draft.recurrences.map(r => (
        <div className="result-row" key={r.weekday + ":" + r.slotId}>
          <span>
            {weekdays[r.weekday - 1]} · {slotName(r.slotId)}
          </span>
          <Button onClick={() => update({ recurrences: draft.recurrences.filter(x => x !== r) })}>
            Quitar
          </Button>
        </div>
      ))}
      <div className="fields">
        <Field label="Día semanal">
          <select value={day} onChange={e => setDay(+e.target.value)}>
            {weekdays.map((w, i) => (
              <option key={w} value={i + 1}>
                {w}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Franja recurrente">
          <select value={slot} onChange={e => setSlot(e.target.value)}>
            <option value="">Elige franja</option>
            {visibleSlots.map(s => (
              <option key={s.id} value={s.id}>
                {s.name}
                {s.startsAt ? " · " + s.startsAt : ""}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Button
        disabled={!slot || draft.recurrences.some(x => x.weekday === day && x.slotId === slot)}
        onClick={() =>
          update({ recurrences: [...draft.recurrences, { weekday: day, slotId: slot }] })
        }
      >
        Agregar recurrencia
      </Button>
      {!!conflicts.length && (
        <div ref={conflictRef} className="notice notice--warning" role="status">
          <strong>
            {conflicts.length} {conflicts.length === 1 ? "conflicto" : "conflictos"} de día/franja
          </strong>
          {conflicts.map(c => (
            <p key={c.run.id}>
              {c.activity.private && space.settings.hidePrivateByDefault !== false
                ? "Plan privado"
                : c.activity.title}
            </p>
          ))}
          <Check
            label="Quitar la agenda completa de estos planes (sin cerrar sus recorridos)"
            checked={replace}
            onChange={setReplace}
          />
          <small>Si no deseas sustituirlos, modifica la franja o guarda sin horario.</small>
        </div>
      )}
      <h3>Excepciones por fecha</h3>
      {draft.exceptions.map(r => (
        <div className="result-row" key={r.on + ":" + r.slotId}>
          <span>
            {r.on} · {slotName(r.slotId)} · {r.action === "add" ? "Añadir" : "Omitir"}
          </span>
          <Button onClick={() => update({ exceptions: draft.exceptions.filter(x => x !== r) })}>
            Quitar
          </Button>
        </div>
      ))}
      <div className="fields">
        <Field label="Fecha de excepción">
          <input type="date" value={exceptionDay} onChange={e => setExceptionDay(e.target.value)} />
        </Field>
        <Field label="Franja de excepción">
          <select value={exceptionSlot} onChange={e => setExceptionSlot(e.target.value)}>
            <option value="">Elige franja</option>
            {visibleSlots.map(s => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Acción de excepción">
          <select
            value={exceptionAction}
            onChange={e => setExceptionAction(e.target.value as "add" | "skip")}
          >
            <option value="add">Añadir</option>
            <option value="skip">Omitir</option>
          </select>
        </Field>
      </div>
      <Button
        disabled={!exceptionSlot || !exceptionDay}
        onClick={() =>
          update({
            exceptions: [
              ...draft.exceptions.filter(x => x.on !== exceptionDay || x.slotId !== exceptionSlot),
              { on: exceptionDay, slotId: exceptionSlot, action: exceptionAction },
            ],
          })
        }
      >
        Agregar excepción
      </Button>
      <h3>Duración estimada (opcional)</h3>
      <div className="fields">
        <Field label="Minutos mínimos">
          <input type="number" min={1} value={min} onChange={e => setMin(e.target.value)} />
        </Field>
        <Field label="Minutos máximos">
          <input type="number" min={1} value={max} onChange={e => setMax(e.target.value)} />
        </Field>
      </div>
      {!durationOk && <p role="status">Completa ambos minutos con un rango válido.</p>}
      {invalidSlot && <p role="status">Retira las franjas que ya no están activas.</p>}
      <details>
        <summary>Guardar como plantilla</summary>
        <Field label="Nombre de plantilla de agenda">
          <input value={preset} onChange={e => setPreset(e.target.value)} />
        </Field>
        <Button
          disabled={busy || !preset.trim() || !durationOk || invalidSlot}
          onClick={async () => {
            if (
              await commit(
                w => saveAgendaPreset(w, { id: id(), name: preset.trim(), agenda }),
                "Plantilla de agenda guardada."
              )
            )
              setPreset("");
          }}
        >
          Guardar como plantilla de agenda
        </Button>
        {selectedPreset && (
          <Button
            disabled={busy || !preset.trim() || !durationOk || invalidSlot}
            onClick={() => {
              if (
                window.confirm(
                  "¿Actualizar la plantilla seleccionada? Las agendas ya guardadas no cambian."
                )
              )
                void commit(
                  w => saveAgendaPreset(w, { id: selectedPreset, name: preset.trim(), agenda }),
                  "Plantilla de agenda actualizada."
                );
            }}
          >
            Actualizar plantilla seleccionada
          </Button>
        )}
      </details>
      <div className="agenda-actions">
        {conflicts.length > 0 && !replace && (
          <Button
            variant="quiet"
            onClick={() => conflictRef.current?.scrollIntoView({ block: "center" })}
          >
            Ver {conflicts.length} {conflicts.length === 1 ? "conflicto" : "conflictos"}
          </Button>
        )}
        {!valid && (
          <small role="status">
            {conflicts.length && !replace
              ? "Resuelve el conflicto antes de guardar."
              : invalidSlot
                ? "Elige franjas activas."
                : "Completa una duración válida."}
          </small>
        )}
        {error}
        <div className="actions agenda-action-buttons">
          <Button variant="primary" type="submit" disabled={busy || !valid}>
            Guardar agenda
          </Button>
          <Button
            disabled={busy}
            onClick={async () => {
              if (await commit(w => saveAgenda(w, activity.id, run.id, null), "Plan sin horario."))
                onSaved();
            }}
          >
            Dejar sin horario
          </Button>
        </div>
      </div>
    </form>
  );
}
export function CalendarView({
  space,
  onOpen,
  initialDay,
}: {
  space: SpaceDocument;
  onOpen: (aid: string, rid: string) => void;
  initialDay?: string;
}) {
  const [start, setStart] = useViewState(
      space.space.id,
      "agenda-start",
      initialDay ?? beginningOfWeek(localDay(), space.settings.planning?.weekStartsOn)
    ),
    [priv, setPriv] = useViewState(space.space.id, "agenda-private", false);
  const weeks = space.settings.planning?.scheduleWeeks ?? 1;
  const rows = calendar(space, start, weeks * 7, priv);
  const load = estimateTotals(rows.flatMap(x => x.items));
  return (
    <section className="panel">
      <h2>Agenda</h2>
      <div className="actions">
        <Button aria-label="Semana anterior" onClick={() => setStart(addDays(start, -7))}>
          Anterior
        </Button>
        <Button
          onClick={() =>
            setStart(beginningOfWeek(localDay(), space.settings.planning?.weekStartsOn))
          }
        >
          Hoy
        </Button>
        <Button aria-label="Semana siguiente" onClick={() => setStart(addDays(start, 7))}>
          Siguiente
        </Button>
      </div>
      <Field label="Desde">
        <input
          type="date"
          value={start}
          onChange={e => {
            if (e.target.value) setStart(e.target.value);
          }}
        />
      </Field>
      <Check label="Incluir privadas" checked={priv} onChange={setPriv} />
      <div className="inset">
        <strong>Carga prevista del periodo</strong>
        <p>
          {load.estimated ? load.min + "–" + load.max + " min estimados" : "Sin duración estimada"}{" "}
          · {load.estimated + load.unknown} citas
          {load.unknown ? " · " + load.unknown + " sin estimación" : ""}
        </p>
        <small>
          No es tiempo jugado. No se suman minutos inventados para las citas sin duración.
        </small>
      </div>
      {weeks > 1 && (
        <details>
          <summary>Carga semanal prevista</summary>
          {Array.from({ length: weeks }, (_, i) => {
            const week = rows.slice(i * 7, i * 7 + 7),
              total = estimateTotals(week.flatMap(d => d.items));
            return (
              <p key={week[0].day}>
                {dateLabel(week[0].day)} – {dateLabel(week.at(-1)!.day)}:{" "}
                {total.estimated ? total.min + "–" + total.max + " min" : "Sin duración estimada"} ·{" "}
                {total.unknown} sin estimación
              </p>
            );
          })}
        </details>
      )}
      {rows.map(({ day, items }) => (
        <section className="agenda-day" key={day}>
          <strong>{dateLabel(day)}</strong>
          {items.length > 0 &&
            (() => {
              const total = estimateTotals(items);
              return (
                <small>
                  {total.estimated
                    ? total.min + "–" + total.max + " min estimados"
                    : "Sin duración estimada"}
                  {total.unknown ? " · " + total.unknown + " sin estimación" : ""}
                </small>
              );
            })()}
          {items.length ? (
            items.map(({ activity, run, slot, estimate }) => (
              <div className="inset" key={run.id + slot.id}>
                <small>
                  {slot.name}
                  {slot.startsAt ? " · " + slot.startsAt + "–" + slot.endsAt : ""}
                  {estimate
                    ? " · " + estimate.minMinutes + "–" + estimate.maxMinutes + " min estimados"
                    : ""}
                </small>
                <Button onClick={() => onOpen(activity.id, run.id)}>{activity.title}</Button>
              </div>
            ))
          ) : (
            <small>Sin horario</small>
          )}
        </section>
      ))}
    </section>
  );
}
export function PlanningSettings({
  space,
  busy,
  commit,
  error,
}: { space: SpaceDocument } & StageProps) {
  const p = space.settings.planning ?? {};
  const [weights, setWeights] = useState({ ...defaultWeights, ...p.weights });
  const [rules, setRules] = useState((p.rulesNotes ?? []).join("\n"));
  const weightLabels = {
    activityPriority: "Prioridad de actividad",
    manualOrder: "Orden manual",
    resourceRecency: "Tiempo desde último uso",
    resourcePriority: "Prioridad de recurso",
    resourceBusy: "Balance de recursos ocupados",
    diversity: "Diversidad de equipos",
  };
  const [name, setName] = useState(""),
    [ids, setIds] = useState<string[]>([]);
  return (
    <section className="panel">
      <h2 id="settings-planning" tabIndex={-1}>
        Configuración de planificación
      </h2>
      <Field label="Inicio de semana">
        <select
          value={p.weekStartsOn ?? 1}
          disabled={busy}
          onChange={e =>
            void commit(w =>
              savePlanningSettings(w, { weekStartsOn: Number(e.target.value) as 1 | 7 })
            )
          }
        >
          <option value={1}>Lunes</option>
          <option value={7}>Domingo</option>
        </select>
      </Field>
      <Field
        label="Posición al aplazar"
        hint="Se respeta cualquier puesto fijo; sin hueco posterior se usa el último libre."
      >
        <select
          value={p.deferPosition ?? 2}
          disabled={busy}
          onChange={e =>
            void commit(w => savePlanningSettings(w, { deferPosition: Number(e.target.value) }))
          }
        >
          {[...new Set([1, 2, 3, 5, 10, p.deferPosition ?? 2])]
            .sort((a, b) => a - b)
            .map(n => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
        </select>
      </Field>
      <Field label="Cantidad de sugerencias">
        <select
          value={p.recommendationCount ?? 5}
          disabled={busy}
          onChange={e =>
            void commit(w => savePlanningSettings(w, { recommendationCount: +e.target.value }))
          }
        >
          {[...new Set([3, 5, 8, 10, p.recommendationCount ?? 5])].map(x => (
            <option key={x} value={x}>
              {x}
            </option>
          ))}
        </select>
      </Field>
      <Check
        label="Mostrar sugerencias en Inicio"
        checked={p.autoSuggestNext !== false}
        disabled={busy}
        onChange={v => void commit(w => savePlanningSettings(w, { autoSuggestNext: v }))}
      />

      <details>
        <summary>Ayuda y notas de planificación</summary>
        <p>
          Las sugerencias combinan los pesos y las relaciones elegibles; no cambian el orden manual.
          Aplazar mueve la intención sin reescribir recorridos.
        </p>
        <Field label="Notas de reglas personales (una por línea)">
          <textarea value={rules} onChange={e => setRules(e.target.value)} />
        </Field>
        <small>Son recordatorios, no reglas ejecutables ni cambios automáticos de estado.</small>
        <Button
          disabled={busy}
          onClick={() =>
            void commit(
              w =>
                savePlanningSettings(w, {
                  rulesNotes: rules
                    .split("\n")
                    .map(x => x.trim())
                    .filter(Boolean),
                }),
              "Notas de planificación guardadas."
            )
          }
        >
          Guardar notas
        </Button>
      </details>
      <details>
        <summary>Ajustar importancia de sugerencias</summary>
        {Object.entries(weightLabels).map(([k, l]) => (
          <Field key={k} label={l}>
            <input
              type="range"
              min={0}
              max={3}
              step={0.1}
              value={weights[k as keyof typeof weights]}
              onChange={e => setWeights(x => ({ ...x, [k]: +e.target.value }))}
            />
          </Field>
        ))}
        <div className="actions">
          <Button
            disabled={busy}
            onClick={() =>
              void commit(w => savePlanningSettings(w, { weights }), "Pesos guardados.")
            }
          >
            Guardar pesos
          </Button>
          <Button onClick={() => setWeights(defaultWeights)}>Restablecer borrador</Button>
        </div>
      </details>
      {space.settings.capabilities.includes("agenda") && (
        <details>
          <summary>Perfiles y horizonte de agenda</summary>
          <Field label="Semanas visibles">
            <select
              value={p.scheduleWeeks ?? 1}
              onChange={e =>
                void commit(w => savePlanningSettings(w, { scheduleWeeks: +e.target.value }))
              }
            >
              {[...new Set([1, 2, 4, p.scheduleWeeks ?? 1])].map(x => (
                <option key={x} value={x}>
                  {x}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Perfil preferido">
            <select
              value={p.preferredSlotProfileId ?? ""}
              onChange={e => {
                const value = e.target.value;
                if (value)
                  void commit(w => savePlanningSettings(w, { preferredSlotProfileId: value }));
              }}
            >
              <option value="" disabled>
                Sin perfil preferido
              </option>
              {p.slotProfiles?.map(x => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Nombre de perfil">
            <input value={name} onChange={e => setName(e.target.value)} />
          </Field>
          {space.catalogs.slots
            .filter(s => !s.retired)
            .map(s => (
              <Check
                key={s.id}
                label={s.name}
                checked={ids.includes(s.id)}
                onChange={v => setIds(x => (v ? [...x, s.id] : x.filter(i => i !== s.id)))}
              />
            ))}
          {!space.catalogs.slots.some(s => !s.retired) && (
            <p>Crea franjas en Catálogos antes de guardar perfiles.</p>
          )}
          <Button
            disabled={busy || !name.trim() || !ids.length}
            onClick={async () => {
              if (
                await commit(
                  w => saveSlotProfile(w, { id: id(), name: name.trim(), slotIds: ids }),
                  "Perfil de franjas guardado."
                )
              ) {
                setName("");
                setIds([]);
              }
            }}
          >
            Guardar perfil
          </Button>
        </details>
      )}
      {error}
    </section>
  );
}
export function PeriodGoals({
  space,
  busy,
  commit,
  editable = false,
}: { space: SpaceDocument; editable?: boolean } & StageProps) {
  const [period, setPeriod] = useState(localDay().slice(0, 7)),
    [metric, setMetric] = useState<PeriodGoal["metric"]>("completed"),
    [target, setTarget] = useState("1");
  const goals = space.settings.periodGoals ?? [];
  return (
    <section className="panel">
      <h2 id="settings-goals" tabIndex={-1}>
        Metas por periodo
      </h2>
      {goals.length ? (
        goals.map(g => (
          <div className="inset" key={g.id}>
            <strong>
              {g.period} · {metricNames[g.metric]}
            </strong>
            <p>
              {periodValue(space, g)} / {g.target}
            </p>
            <progress
              aria-label={metricNames[g.metric]}
              max={g.target}
              value={Math.min(g.target, periodValue(space, g))}
            />
            {editable && (
              <Button
                disabled={busy}
                onClick={() => void commit(w => savePeriodGoal(w, null, g.id), "Meta retirada.")}
              >
                Quitar meta
              </Button>
            )}
          </div>
        ))
      ) : (
        <Empty
          title="Sin metas por periodo"
          description="El progreso solo cuenta hechos con fecha, no estimaciones."
        />
      )}
      {editable && (
        <form
          onSubmit={e => {
            e.preventDefault();
            if (
              /^\d{4}(-(?:0[1-9]|1[0-2]))?$/.test(period) &&
              Number.isInteger(+target) &&
              +target > 0
            )
              void commit(
                w =>
                  savePeriodGoal(
                    w,
                    {
                      id: goals.find(g => g.period === period && g.metric === metric)?.id ?? id(),
                      period,
                      metric,
                      target: +target,
                    },
                    goals.find(g => g.period === period && g.metric === metric)?.id ?? ""
                  ),
                "Meta guardada."
              );
          }}
        >
          <Field label="Periodo (AAAA o AAAA-MM)">
            <input
              value={period}
              onChange={e => setPeriod(e.target.value)}
              pattern="[0-9]{4}(-[0-9]{2})?"
              required
            />
          </Field>
          <Field label="Medida">
            <select
              value={metric}
              onChange={e => setMetric(e.target.value as PeriodGoal["metric"])}
            >
              {Object.entries(metricNames).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Objetivo">
            <input
              type="number"
              min={1}
              value={target}
              onChange={e => setTarget(e.target.value)}
              required
            />
          </Field>
          <Button
            variant="primary"
            type="submit"
            disabled={
              busy ||
              !/^\d{4}(-(?:0[1-9]|1[0-2]))?$/.test(period) ||
              !Number.isInteger(+target) ||
              +target < 1
            }
          >
            Guardar meta
          </Button>
        </form>
      )}
    </section>
  );
}
