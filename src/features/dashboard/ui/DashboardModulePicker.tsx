import type { DashboardModule } from "../../../shared/kernel/quest";
import { DASHBOARD_MODULES } from "../../../shared/kernel/activityTools";
import { CheckRow } from "../../../shared/ui";
const labels: Record<DashboardModule, string> = {
  metrics: "Indicadores",
  missions: "Misiones activas",
  today: "Plan de hoy",
  rotation: "Sugerencias",
  resources: "Recursos",
  log: "Bitácora",
};
export function DashboardModulePicker({
  modules,
  onChange,
}: {
  modules: readonly DashboardModule[];
  onChange(modules: DashboardModule[]): void;
}) {
  return (
    <details>
      <summary>Personalizar inicio</summary>
      {DASHBOARD_MODULES.map(module => (
        <CheckRow key={module}>
          <input
            type="checkbox"
            checked={modules.includes(module)}
            onChange={e =>
              onChange(e.target.checked ? [...modules, module] : modules.filter(m => m !== module))
            }
          />
          <span>{labels[module]}</span>
        </CheckRow>
      ))}
    </details>
  );
}
