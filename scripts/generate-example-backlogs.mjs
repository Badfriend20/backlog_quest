import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import prettier from "prettier";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const initial = JSON.parse(await readFile(path.join(root, "src/data/backlog.json"), "utf8"));
const outputDirectory = path.join(root, "public/examples");
const createdAt = "2026-07-29T12:00:00.000Z";

const definitions = [
  {
    id: "generic",
    fileName: "backlog-quest-ejemplo-generico.json",
    profile: "generic",
    title: "Ejemplos · Actividades variadas",
    channels: ["Presencial", "En línea", "En casa"],
    resources: ["Espacio principal", "Equipo portátil", "Lugar compartido"],
    content: ["Objetivo principal", "Preparación", "Cierre"],
    names: [
      "Preparar un portafolio personal",
      "Explorar una ruta de senderismo",
      "Completar una serie documental",
      "Crear un jardín de interior",
      "Organizar fotografías familiares",
      "Practicar conversación semanal",
      "Visitar una exposición temporal",
      "Aprender una receta nueva",
      "Rediseñar el espacio de trabajo",
      "Escuchar una temporada de pódcast",
      "Construir un álbum de viaje",
      "Participar en un club local",
      "Completar un reto de movilidad",
      "Planear una excursión de fin de semana",
      "Digitalizar documentos importantes",
    ],
  },
  {
    id: "gaming",
    fileName: "backlog-quest-ejemplo-videojuegos.json",
    profile: "gaming",
    title: "Ejemplos · Videojuegos",
    channels: ["PC", "Consola", "Nube"],
    resources: ["Equipo de escritorio", "Consola portátil", "Sala principal"],
    content: ["Campaña principal", "Contenido adicional", "Desafíos opcionales"],
    names: [
      "Ecos de Aster",
      "La torre de cobre",
      "Jardines de Neón",
      "Cartógrafos del vacío",
      "Último tren a Borealia",
      "Islas de cristal",
      "Archivo Meridian",
      "Ceniza y circuito",
      "Bosque de relojes",
      "Órbita perdida",
      "El faro imposible",
      "Taller de autómatas",
      "Mareas de titanio",
      "Ciudad bajo cero",
      "Crónicas del cometa",
    ],
  },
  {
    id: "reading",
    fileName: "backlog-quest-ejemplo-lectura.json",
    profile: "reading",
    title: "Ejemplos · Lectura",
    channels: ["Libro físico", "Lector digital", "Biblioteca"],
    resources: ["Estantería personal", "Lector electrónico", "Sala de lectura"],
    content: ["Texto principal", "Apéndices", "Notas de lectura"],
    names: [
      "La ciudad de los puentes",
      "Atlas de nubes pequeñas",
      "El oficio de observar",
      "Cartas desde el norte",
      "Breve historia del color",
      "Los jardines del tiempo",
      "Manual de preguntas difíciles",
      "La casa de las mareas",
      "Ensayos sobre lo cotidiano",
      "El mapa y la memoria",
      "Voces de la montaña",
      "Ciencia para días tranquilos",
      "El último archivo",
      "Historias de una plaza",
      "Cuaderno de futuros posibles",
    ],
  },
  {
    id: "learning",
    fileName: "backlog-quest-ejemplo-aprendizaje.json",
    profile: "learning",
    title: "Ejemplos · Aprendizaje",
    channels: ["Aula virtual", "Taller presencial", "Material autónomo"],
    resources: ["Computadora personal", "Cuaderno de práctica", "Laboratorio compartido"],
    content: ["Módulo principal", "Práctica guiada", "Proyecto final"],
    names: [
      "Fundamentos de diseño accesible",
      "Introducción al análisis de datos",
      "Escritura clara para equipos",
      "Fotografía con luz natural",
      "Conversación básica en italiano",
      "Primeros pasos con electrónica",
      "Historia del arte moderno",
      "Gestión personal del conocimiento",
      "Modelado tridimensional inicial",
      "Finanzas personales esenciales",
      "Presentaciones con narrativa",
      "Pensamiento estadístico",
      "Ilustración digital práctica",
      "Huerto urbano desde cero",
      "Mantenimiento básico de bicicletas",
    ],
  },
  {
    id: "projects",
    fileName: "backlog-quest-ejemplo-proyectos.json",
    profile: "projects",
    title: "Ejemplos · Proyectos",
    channels: ["Local", "Repositorio compartido", "Taller"],
    resources: ["Estación de trabajo", "Tableta portátil", "Mesa de prototipos"],
    content: ["Entregable principal", "Validación", "Documentación"],
    names: [
      "Renovar el sitio personal",
      "Crear un archivo fotográfico",
      "Automatizar el reporte mensual",
      "Diseñar un mueble modular",
      "Publicar una guía interna",
      "Migrar notas al nuevo sistema",
      "Preparar una exposición colectiva",
      "Construir un sensor ambiental",
      "Catalogar la biblioteca familiar",
      "Lanzar un boletín trimestral",
      "Rediseñar el proceso de bienvenida",
      "Producir un episodio piloto",
      "Crear un kit de identidad visual",
      "Documentar recetas familiares",
      "Organizar un intercambio comunitario",
    ],
  },
  {
    id: "custom-cooking",
    fileName: "backlog-quest-ejemplo-personalizado-cocina.json",
    profile: "custom",
    title: "Ejemplos · Cocina personalizada",
    channels: ["Recetario", "Curso en línea", "Taller presencial"],
    resources: ["Cocina principal", "Horno portátil", "Mesa de preparación"],
    content: ["Preparación base", "Acompañamiento", "Presentación final"],
    names: [
      "Pan rústico de fermentación lenta",
      "Sopa de tomate asado",
      "Tacos de setas al pastor",
      "Pasta fresca con hierbas",
      "Curry suave de garbanzos",
      "Tarta de cítricos",
      "Ensalada templada de granos",
      "Galletas de avena y cacao",
      "Caldo vegetal concentrado",
      "Pizza de masa integral",
      "Arroz especiado con verduras",
      "Helado de fruta sin lácteos",
      "Empanadas horneadas",
      "Salsa picante fermentada",
      "Desayuno de temporada",
    ],
    customVocabulary: {
      activity: "receta",
      activities: "recetas",
      collection: "recetario",
      variant: "versión",
      variants: "versiones",
      channel: "fuente",
      channels: "fuentes",
      accessMethod: "disponibilidad",
      resource: "equipo",
      resources: "equipos",
      journey: "preparación",
      journeys: "preparaciones",
      repetition: "repetición",
      repetitions: "repeticiones",
      content: "parte",
      contents: "partes",
      mission: "menú activo",
      missions: "menús activos",
      statusPending: "Por conseguir",
      statusActive: "Cocinando",
      statusSecondary: "Preparación secundaria",
      statusRepeating: "Repitiendo receta",
      statusPaused: "En pausa",
      statusFinished: "Preparada",
      statusCompleted: "Dominada",
      statusAbandoned: "Descartada",
    },
  },
];

const activityStatuses = [
  "En curso",
  "Repitiendo",
  "En curso secundario",
  "Disponible",
  "En lista",
  "Pausado",
  "Terminado",
  "Completado",
  "Abandonado",
  "Al final",
  "En consideración",
  "Pendiente de acceso",
  "Terminado",
  "Disponible",
  "Completado",
];
const queueStates = [
  "active",
  "active",
  "active",
  "queued",
  "paused",
  "deferred",
  "replay",
  "archived",
  "low-interest",
  "wishlist",
  "blocked",
  "replay-later",
  "queued",
  "deferred",
  "archived",
];

const accessMethods = ["Propio", "Préstamo", "Suscripción", "Gratuito"];
function buildExampleJourney({
  id,
  number,
  state,
  contentId,
  accessId,
  resource,
  index,
  definition,
  closed,
  completion,
  channel,
}) {
  const journey = {
    id: id + "-journey-1",
    ordinal: 1,
    state,
    scope: { kind: "content", contentId },
    context: { accessId, resourceId: resource.id },
    previousContexts: [],
    startedOn: `2026-07-${String(1 + (index % 9)).padStart(2, "0")}`,
    notes: "Recorrido de demostración.",
    ...(number <= 3
      ? {
          agenda: {
            slots: [
              { weekday: 1 + index, slotId: ["first", "second", "flexible"][index] },
              { weekday: 4 + index, slotId: ["first", "second", "flexible"][index] },
            ],
            durationMin: 30 + index * 15,
            durationMax: 60 + index * 15,
            exceptions:
              index === 0
                ? [
                    {
                      id: definition.id + "-override-1",
                      date: "2026-08-03",
                      slotId: "first",
                      action: "skip",
                      notes: "Excepción de ejemplo.",
                    },
                  ]
                : [],
          },
        }
      : {}),
    ...(closed
      ? {
          endedOn: `2026-07-${String(15 + (index % 10)).padStart(2, "0")}`,
          completion,
          snapshot: {
            scopeTitle: definition.content[0],
            channelName: channel.name,
            accessMethodName: accessMethods[index % accessMethods.length],
            resourceName: resource.name,
          },
        }
      : {}),
  };
  return journey;
}
function exampleState(status, number) {
  const closed =
    ["Terminado", "Completado", "Abandonado"].includes(status) ||
    (number > 3 && number % 2 === 0 && status !== "Pausado");
  const outcome = { Completado: "completed", Abandonado: "abandoned" }[status] ?? "finished";
  let state = outcome;
  if (status === "Pausado") state = "paused";
  if (number <= 3) state = "active";
  const hasJourney = number <= 3 || number % 2 === 0 || closed;
  const completion = outcome === "abandoned" ? "none" : "activity";
  let contentStatus = "not-started";
  if (closed) contentStatus = outcome;
  if (status === "Pausado") contentStatus = "paused";
  if (number <= 3) contentStatus = "active";
  return { closed, outcome, state, hasJourney, completion, contentStatus };
}
function buildExample(definition) {
  const channels = definition.channels.map((name, i) => ({
    id: `${definition.id}-channel-${i + 1}`,
    name,
    active: true,
  }));
  const resources = definition.resources.map((name, i) => ({
    id: `${definition.id}-resource-${i + 1}`,
    name,
    kind: ["computer", "handheld", "custom"][i],
    active: true,
    priority: ["Alta", "Media", "Baja"][i],
    notes: `Recurso ${i + 1} de demostración.`,
  }));
  const activities = definition.names.map((title, index) => {
    const number = index + 1;
    const id = `${definition.id}-activity-${number}`;
    const status = activityStatuses[index];
    const contentId = id + "-content-main";
    const accessId = id + "-variant-main";
    const channel = channels[index % channels.length];
    const resource = resources[index % resources.length];
    const makeAccess = (id, offset) => ({
      id,
      channelId: channels[(index + offset) % channels.length].id,
      accessMethod: accessMethods[(index + offset) % accessMethods.length],
      resourceIds: [resources[(index + offset) % resources.length].id],
      status: "Disponible",
      priority: ["Alta", "Media", "Baja"][index % 3],
      idealSession: ["first", "second", "flexible"][index % 3],
      crossCopyProgress: ["shared", "separate", "partial", "unknown"][index % 4],
      notes: "Acceso de demostración.",
    });
    const { closed, state, hasJourney, completion, contentStatus } = exampleState(status, number);
    const journey = buildExampleJourney({
      id,
      number,
      state,
      contentId,
      accessId,
      resource,
      index,
      definition,
      closed: closed && number > 3,
      completion,
      channel,
    });
    return {
      id,
      title,
      type: definition.profile,
      status,
      priority: ["S", "Alta", "Media", "Baja"][index % 4],
      suggestedSession: ["first", "second", "flexible"][index % 3],
      private: number % 7 === 0,
      notes: `Ejemplo ${number}: combina estado, prioridad, modalidad, contenido y recurso.`,
      tags: [`ejemplo-${definition.id}`, ["corto", "medio", "largo"][index % 3]],
      progress: {
        checkpoint: hasJourney ? `Etapa ${Math.min(number, 5)}` : "",
        untrackedCompletions: status === "Repitiendo" ? 1 : 0,
        lastPlayedAt: hasJourney ? (journey.endedOn ?? journey.startedOn) : null,
      },
      accesses: [
        makeAccess(accessId, 0),
        ...(number % 3 === 0 ? [makeAccess(id + "-variant-alt", 1)] : []),
      ],
      journeys: hasJourney ? [journey] : [],
      contents: [
        {
          id: contentId,
          title: definition.content[0],
          type: "campaign",
          status: contentStatus,
          notes: "Contenido principal del ejemplo.",
        },
        ...(number % 4 === 0
          ? [
              {
                id: id + "-content-extra",
                title: definition.content[1],
                type: "custom",
                status: "not-started",
                notes: "Contenido adicional.",
              },
            ]
          : []),
      ],
      dependencies:
        number > 1 && number % 5 === 0 ? [`${definition.id}-activity-${number - 1}`] : [],
      availableFrom: status === "Pendiente de acceso" ? "2026-10-01" : null,
    };
  });
  return {
    ...initial,
    meta: {
      title: definition.title,
      createdAt,
      updatedAt: createdAt,
      source: "Backlog Quest · datos de demostración",
      notes: "Conjunto ficticio y reversible para explorar las funciones.",
    },
    settings: {
      ...initial.settings,
      vocabularyProfile: definition.profile,
      customVocabulary: definition.customVocabulary ?? {},
      activeView: "dashboard",
    },
    catalogs: {
      ...initial.catalogs,
      channels,
      resources,
      accessMethods,
      resourceKinds: ["computer", "handheld", "custom"],
    },
    activities,
    queue: activities.map((activity, index) => ({
      activityId: activity.id,
      position: index + 1,
      state: queueStates[index],
      preferredAccessId: activity.accesses[0].id,
      preferredResourceId: resources[index % resources.length].id,
      preferredSlotId: ["first", "second", "flexible"][index % 3],
      replayIntent: ["unknown", "yes", "maybe", "no"][index % 4],
      availableFrom: activity.availableFrom,
      pinned: index === 0,
      pinnedPosition: index === 0 ? 1 : null,
      deferredAt: queueStates[index] === "deferred" ? "2026-07-20" : null,
      reason: `Caso ${index + 1} de la demostración.`,
    })),
    events: activities.slice(0, 5).map((activity, index) => ({
      id: `${definition.id}-log-${index + 1}`,
      type: "example",
      gameId: activity.id,
      missionId: index < 3 ? activity.journeys[0].id : null,
      at: `2026-07-${String(20 + index).padStart(2, "0")}T12:00:00.000Z`,
      description: `Actividad de demostración registrada para ${activity.title}.`,
    })),
  };
}

await mkdir(outputDirectory, { recursive: true });
for (const definition of definitions) {
  const target = path.join(outputDirectory, definition.fileName);
  const formatting = await prettier.resolveConfig(target);
  const json = await prettier.format(JSON.stringify(buildExample(definition)), {
    ...formatting,
    filepath: target,
  });
  await writeFile(target, json, "utf8");
}

console.log(`Generados ${definitions.length} respaldos de ejemplo en ${outputDirectory}.`);
