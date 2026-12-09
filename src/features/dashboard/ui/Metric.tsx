import { CardSurface, Icon, type IconName } from "../../../shared/ui";

export function Metric({
  label,
  value,
  note,
  icon,
  progress,
}: {
  label: string;
  value: number | string;
  note: string;
  icon: IconName;
  progress?: number;
}) {
  return (
    <CardSurface className="metric-card">
      <div className="metric-label">
        <span>{label}</span>
        <span className="metric-icon">
          <Icon name={icon} size={18} />
        </span>
      </div>
      <strong>{value}</strong>
      <small>{note}</small>
      {progress !== undefined && (
        <progress aria-label="Porcentaje del catálogo terminado" max={100} value={progress} />
      )}
    </CardSurface>
  );
}
