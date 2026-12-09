import { Button, Icon } from "../../../shared/ui";
import { localDateKey } from "../../../shared/kernel/rotationPreferences";

type Props = {
  title: string;
  loadLabel: string;
  previousDisabled: boolean;
  onPrevious(): void;
  onNext(): void;
  onToday(): void;
  onExport(): void;
  exportLabel: string;
  date?: string;
  onDate?(value: string): void;
};

export function PlanToolbar({
  title,
  loadLabel,
  previousDisabled,
  onPrevious,
  onNext,
  onToday,
  onExport,
  exportLabel,
  date,
  onDate,
}: Props) {
  return (
    <section className="plan-toolbar" aria-label="Navegación del calendario">
      <div className="plan-period">
        <Button aria-label="Anterior" disabled={previousDisabled} onClick={onPrevious}>
          <Icon name="left" />
        </Button>
        <h2>{title}</h2>
        <Button aria-label="Siguiente" onClick={onNext}>
          <Icon name="right" />
        </Button>
      </div>
      <div className="plan-toolbar-actions">
        <Button onClick={onToday}>Hoy</Button>
        {date !== undefined && (
          <label className="plan-date-picker">
            <span>Desde</span>
            <input
              type="date"
              min={localDateKey()}
              value={date}
              onChange={event => onDate?.(event.target.value)}
            />
          </label>
        )}
        <Button aria-label={exportLabel} onClick={onExport}>
          Exportar ICS
        </Button>
      </div>
      <p className="plan-load">{loadLabel}</p>
    </section>
  );
}
