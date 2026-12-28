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

// Vocabulary changes presentation only: canonical IDs/state keys never depend on it.
import type { Execution, SpaceDocument, Vocabulary } from "../domain/model";
export const defaultVocabulary: Required<Vocabulary> = {
  activity: "Actividad",
  activities: "Actividades",
  collection: "Biblioteca",
  access: "Acceso",
  accesses: "Accesos",
  platform: "Plataforma",
  platforms: "Plataformas",
  accessMethod: "Método de acceso",
  resource: "Recurso físico",
  resources: "Recursos físicos",
  environment: "Entorno",
  environments: "Entornos",
  part: "Parte",
  parts: "Partes",
  execution: "Ejecución",
  executions: "Ejecuciones",
  repetition: "Repetición",
  repetitions: "Repeticiones",
  mission: "Misión",
  missions: "Misiones",
  statusPending: "Pendiente",
  statusActive: "En curso",
  statusSecondary: "Secundaria",
  statusRepeating: "Repitiendo",
  statusPaused: "Pausada",
  statusFinished: "Terminada",
  statusCompleted: "Completada",
  statusAbandoned: "Abandonada",
};
const profileVocabulary: Partial<Record<Profile, Vocabulary>> = {
  gaming: { activity: "Juego", activities: "Juegos" },
  reading: {
    activity: "Libro",
    activities: "Libros",
    part: "Capítulo",
    parts: "Capítulos",
    execution: "Lectura",
    executions: "Lecturas",
    repetition: "Relectura",
    repetitions: "Relecturas",
  },
  learning: {
    activity: "Curso",
    activities: "Cursos",
    part: "Módulo",
    parts: "Módulos",
    execution: "Recorrido",
    executions: "Recorridos",
  },
  projects: {
    activity: "Proyecto",
    activities: "Proyectos",
    part: "Etapa",
    parts: "Etapas",
    execution: "Ejecución",
    executions: "Ejecuciones",
  },
};
export function termsFor(space?: SpaceDocument): Required<Vocabulary> {
  return {
    ...defaultVocabulary,
    ...(space ? profileVocabulary[space.settings.profile] : {}),
    ...space?.settings.vocabulary,
  };
}
export const lower = (word: string) => word.toLocaleLowerCase("es");
export function runStatus(space: SpaceDocument, x: Execution) {
  const v = termsFor(space);
  if (x.state === "planned") return space.settings.vocabulary?.statusPending ?? "Planificada";
  if (x.state === "active") return v.statusActive;
  if (x.state === "paused") return v.statusPaused;
  return x.result?.outcome === "abandoned"
    ? v.statusAbandoned
    : x.result?.outcome === "completed"
      ? v.statusCompleted
      : v.statusFinished;
}
export function capabilityName(space: SpaceDocument, cap: Capability) {
  const v = termsFor(space);
  return (
    (
      {
        parts: v.parts,
        accesses: v.accesses,
        resources: v.resources,
        environments: v.environments,
      } as Partial<Record<Capability, string>>
    )[cap] ?? labels[cap]
  );
}
