import { useState } from "react";
import type { Activity } from "../../../shared/kernel/quest";
import { Button, CardSurface, CheckRow, FormGrid, Stack } from "../../../shared/ui";
import { SessionTimer } from "./SessionTimer";

function localDay() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}
export function ActivityExtras({ game, onSave }: { game: Activity; onSave(game: Activity): void }) {
  const [goal, setGoal] = useState("");
  const [label, setLabel] = useState("");
  const [value, setValue] = useState("");
  const [date, setDate] = useState(localDay);
  const [minutes, setMinutes] = useState("30");
  const [notes, setNotes] = useState("");
  const [editingSession, setEditingSession] = useState<string | null>(null);
  const sessions = game.sessions ?? [];
  const goals = game.goals ?? [];
  const fields = game.customFields ?? [];
  return (
    <Stack>
      <CardSurface>
        <h3>
          Objetivos · {goals.filter(item => item.done).length}/{goals.length}
        </h3>
        {goals.map(item => (
          <CheckRow key={item.id}>
            <input
              type="checkbox"
              checked={item.done}
              onChange={event =>
                onSave({
                  ...game,
                  goals: goals.map(entry =>
                    entry.id === item.id ? { ...entry, done: event.target.checked } : entry
                  ),
                })
              }
            />
            <span>{item.title}</span>
            <Button
              size="compact"
              onClick={() =>
                onSave({ ...game, goals: goals.filter(entry => entry.id !== item.id) })
              }
            >
              Quitar
            </Button>
          </CheckRow>
        ))}
        <FormGrid>
          <label>
            Objetivo
            <input value={goal} onChange={event => setGoal(event.target.value)} />
          </label>
          <Button
            disabled={!goal.trim()}
            onClick={() => {
              onSave({
                ...game,
                goals: [...goals, { id: crypto.randomUUID(), title: goal.trim(), done: false }],
              });
              setGoal("");
            }}
          >
            Agregar objetivo
          </Button>
        </FormGrid>
      </CardSurface>
      <CardSurface>
        <h3>Campos personalizados</h3>
        {fields.map(item => (
          <div key={item.id}>
            <strong>{item.label}:</strong> {item.value}{" "}
            <Button
              size="compact"
              onClick={() =>
                onSave({ ...game, customFields: fields.filter(entry => entry.id !== item.id) })
              }
            >
              Quitar
            </Button>
          </div>
        ))}
        <FormGrid>
          <label>
            Nombre
            <input value={label} onChange={event => setLabel(event.target.value)} />
          </label>
          <label>
            Valor
            <input value={value} onChange={event => setValue(event.target.value)} />
          </label>
          <Button
            disabled={!label.trim() || !value.trim()}
            onClick={() => {
              onSave({
                ...game,
                customFields: [
                  ...fields,
                  { id: crypto.randomUUID(), label: label.trim(), value: value.trim() },
                ],
              });
              setLabel("");
              setValue("");
            }}
          >
            Agregar campo
          </Button>
        </FormGrid>
      </CardSurface>
      <CardSurface>
        <h3>Sesiones realizadas</h3>
        <SessionTimer
          activityId={game.id}
          onUse={value => {
            setMinutes(String(value));
            setDate(localDay());
            setEditingSession(null);
          }}
        />
        <p>
          {sessions.reduce((total, item) => total + item.minutes, 0)} minutos registrados ·{" "}
          {sessions.length} sesiones
        </p>
        {sessions.map(item => (
          <div key={item.id}>
            <strong>
              {item.date} · {item.minutes} min
            </strong>
            <p>{item.notes}</p>
            <Button
              size="compact"
              onClick={() => {
                setEditingSession(item.id);
                setDate(item.date);
                setMinutes(String(item.minutes));
                setNotes(item.notes);
              }}
            >
              Editar
            </Button>
            <Button
              size="compact"
              onClick={() => {
                if (window.confirm("¿Eliminar esta sesión?"))
                  onSave({ ...game, sessions: sessions.filter(entry => entry.id !== item.id) });
              }}
            >
              Eliminar
            </Button>
          </div>
        ))}
        {editingSession && (
          <Button
            onClick={() => {
              setEditingSession(null);
              setNotes("");
              setDate(localDay());
              setMinutes("30");
            }}
          >
            Cancelar edición
          </Button>
        )}
        <FormGrid>
          <label>
            Fecha
            <input type="date" value={date} onChange={event => setDate(event.target.value)} />
          </label>
          <label>
            Minutos
            <input
              type="number"
              min="1"
              max="1440"
              value={minutes}
              onChange={event => setMinutes(event.target.value)}
            />
          </label>
          <label className="wide-field">
            Notas
            <textarea value={notes} onChange={event => setNotes(event.target.value)} />
          </label>
          <Button
            disabled={
              !date ||
              !Number.isInteger(Number(minutes)) ||
              Number(minutes) < 1 ||
              Number(minutes) > 1440
            }
            onClick={() => {
              onSave({
                ...game,
                sessions: editingSession
                  ? sessions.map(item =>
                      item.id === editingSession
                        ? { ...item, date, minutes: Number(minutes), notes }
                        : item
                    )
                  : [
                      ...sessions,
                      { id: crypto.randomUUID(), date, minutes: Number(minutes), notes },
                    ],
              });
              setNotes("");
              setEditingSession(null);
            }}
          >
            {editingSession ? "Guardar sesión" : "Registrar sesión"}
          </Button>
        </FormGrid>
      </CardSurface>
    </Stack>
  );
}
