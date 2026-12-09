import type { DashboardModule } from "../../../shared/kernel/quest";
import { DASHBOARD_MODULES } from "../../../shared/kernel/activityTools";
import { Disclosure, Switch } from "../../../shared/ui";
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
    <Disclosure
      label="Personalizar inicio"
      icon="settings"
      value={`${modules.length}/${DASHBOARD_MODULES.length}`}
    >
      <p className="dashboard-picker-hint">Elige los bloques que quieres ver en Inicio.</p>
      <div className="dashboard-picker-options">
        {DASHBOARD_MODULES.map(module => (
          <Switch
            key={module}
            checked={modules.includes(module)}
            onChange={e =>
              onChange(e.target.checked ? [...modules, module] : modules.filter(m => m !== module))
            }
          >
            {labels[module]}
          </Switch>
        ))}
      </div>
    </Disclosure>
  );
}
