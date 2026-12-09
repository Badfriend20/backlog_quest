import type { ActivityField, MeasuredProgress } from "./quest";

export function validActivityField(field: ActivityField): boolean {
  if (
    !field ||
    typeof field.id !== "string" ||
    typeof field.label !== "string" ||
    typeof field.value !== "string"
  )
    return false;
  if (field.type === undefined) return true;
  if (!field.id || !field.label.trim()) return false;
  switch (field.type) {
    case "text":
      return true;
    case "number":
      return Boolean(field.value.trim()) && Number.isFinite(Number(field.value));
    case "boolean":
      return field.value === "true" || field.value === "false";
    case "date": {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(field.value)) return false;
      const date = new Date(field.value + "T00:00:00Z");
      return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === field.value;
    }
    case "select":
      return (
        Array.isArray(field.options) &&
        field.options.every(option => typeof option === "string" && Boolean(option.trim())) &&
        new Set(field.options).size === field.options.length &&
        field.options.includes(field.value)
      );
    default:
      return false;
  }
}

export function normalizeMeasuredProgress(value?: MeasuredProgress): MeasuredProgress | undefined {
  if (!value || typeof value.unit !== "string" || !value.unit.trim()) return undefined;
  const valid = (number: unknown): number is number =>
    typeof number === "number" && Number.isFinite(number) && number >= 0;
  return {
    unit: value.unit.trim(),
    current: valid(value.current) ? value.current : undefined,
    target: valid(value.target) && value.target > 0 ? value.target : undefined,
  };
}
