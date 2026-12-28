import type { Capability, Priority, Profile } from "../domain/model";
import { profileNames } from "../application/commands";
export const profiles = Object.keys(profileNames) as Profile[];
export const labels: Record<Capability, string> = {
  parts: "Partes",
  accesses: "Accesos",
  resources: "Recursos",
  environments: "Entornos",
  planning: "Planificación",
  agenda: "Agenda",
  sessions: "Sesiones",
  progress: "Progreso",
  goals: "Metas",
  customFields: "Campos personalizados",
};
export const priorities: Record<Priority, string> = {
  critical: "Crítica",
  high: "Alta",
  normal: "Normal",
  low: "Baja",
};
