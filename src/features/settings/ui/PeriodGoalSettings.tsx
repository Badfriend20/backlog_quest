import { useState } from "react";
import type { PeriodGoal, PeriodGoalMetric, QuestData } from "../../../shared/kernel/quest";
import {
  localGoalPeriod,
  PERIOD_GOAL_METRICS,
  periodGoalValue,
  validPeriodGoal,
} from "../../../shared/kernel/periodGoals";
import { Button, FormGrid, Eyebrow } from "../../../shared/ui";
import { SettingsCard } from "./SettingsStyles";
import type { SettingsChangeHandler } from "./settingsTypes";

export function PeriodGoalSettings({
  data,
  onChange,
}: {
  data: QuestData;
  onChange: SettingsChangeHandler;
}) {
  const [period, setPeriod] = useState(localGoalPeriod);
  const [metric, setMetric] = useState<PeriodGoalMetric>("sessions");
  const [target, setTarget] = useState("10");
  const [editing, setEditing] = useState<string | null>(null);
  const goals = data.preferences.periodGoals ?? [];
  const draft = { id: editing ?? "new", period, metric, target: Number(target) };

  function save(next: PeriodGoal[]) {
    onChange({ periodGoals: next }, "Objetivos por periodo actualizados.");
    setEditing(null);
  }
  return (
    <SettingsCard>
      <Eyebrow>SEGUIMIENTO</Eyebrow>
      <h2>Objetivos mensuales y anuales</h2>
      <p>
        El avance se calcula desde sesiones reales y recorridos cerrados. Los objetivos anteriores
        se conservan. La privacidad actual determina qué actividades cuentan.
      </p>
      {goals.map(goal => (
        <div className="settings-inset" key={goal.id}>
          <strong>
            {goal.period} · {PERIOD_GOAL_METRICS.find(item => item.id === goal.metric)?.label}
          </strong>
          <p>
            {periodGoalValue(data, goal)} / {goal.target}
          </p>
          <progress
            aria-label={`Avance de ${goal.period}`}
            max={goal.target}
            value={Math.min(goal.target, periodGoalValue(data, goal))}
          />
          <Button
            size="compact"
            onClick={() => {
              setEditing(goal.id);
              setPeriod(goal.period);
              setMetric(goal.metric);
              setTarget(String(goal.target));
            }}
          >
            Editar objetivo
          </Button>
          <Button
            size="compact"
            onClick={() => {
              if (window.confirm("¿Eliminar este objetivo sin modificar el historial?"))
                save(goals.filter(item => item.id !== goal.id));
            }}
          >
            Eliminar objetivo
          </Button>
        </div>
      ))}
      <FormGrid>
        <label>
          Periodo (AAAA o AAAA-MM)
          <input value={period} onChange={event => setPeriod(event.target.value)} />
        </label>
        <label>
          Métrica
          <select
            aria-label="Métrica"
            value={metric}
            onChange={event => setMetric(event.target.value as PeriodGoalMetric)}
          >
            {PERIOD_GOAL_METRICS.map(item => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Meta
          <input
            type="number"
            min="1"
            step="1"
            value={target}
            onChange={event => setTarget(event.target.value)}
          />
        </label>
        <Button
          disabled={!validPeriodGoal(draft)}
          onClick={() => {
            const next = { ...draft, id: editing ?? crypto.randomUUID() };
            save(
              editing ? goals.map(goal => (goal.id === editing ? next : goal)) : [...goals, next]
            );
          }}
        >
          {editing ? "Guardar objetivo de periodo" : "Crear objetivo de periodo"}
        </Button>
        {editing && <Button onClick={() => setEditing(null)}>Cancelar edición</Button>}
      </FormGrid>
    </SettingsCard>
  );
}
