import type {
  Access,
  AccessMethod,
  Activity,
  Channel,
  Content,
  Id,
  QuestModel,
  Resource,
} from "./model";
import {
  ensureNewId,
  getActivity,
  isScheduled,
  replaceActivity,
  requireRule,
  requireText,
  validateContext,
} from "./rules";

type NewActivity = Pick<Activity, "id" | "title"> &
  Partial<Pick<Activity, "kind" | "notes" | "priority" | "availability" | "cover" | "private">>;

export function createActivity(model: QuestModel, input: NewActivity): QuestModel {
  ensureNewId(model.activities, input.id);
  const activity: Activity = {
    ...input,
    title: requireText(input.title, "Nombre"),
    priority: input.priority ?? "normal",
    availability: input.availability ?? "unknown",
    tags: [],
    dependencies: [],
    accesses: [],
    contents: [],
    journeys: [],
    sessions: [],
    untrackedCompletions: 0,
  };
  return {
    ...model,
    activities: [...model.activities, activity],
    queue: [...model.queue, { activityId: activity.id, intent: "next" }],
  };
}

function namedEntry<T extends { id: Id; name: string }>(items: T[], input: T): T {
  ensureNewId(items, input.id);
  const name = requireText(input.name, "Nombre");
  requireRule(
    !items.some(item => item.name.trim().localeCompare(name, "es", { sensitivity: "base" }) === 0),
    "duplicate",
    "Ya existe una opción con ese nombre."
  );
  return { ...input, name };
}

function validateResources(model: QuestModel, ids?: Id[]) {
  if (ids === undefined) return;
  requireRule(ids.length === new Set(ids).size, "duplicate", "Recurso duplicado.");
  requireRule(
    ids.every(id => model.resources.some(item => item.id === id && !item.retired)),
    "not-found",
    "Hay recursos inexistentes o retirados."
  );
}

export function addResource(model: QuestModel, input: Resource): QuestModel {
  return { ...model, resources: [...model.resources, namedEntry(model.resources, input)] };
}

export function addChannel(model: QuestModel, input: Channel): QuestModel {
  validateResources(model, input.allowedResourceIds);
  return {
    ...model,
    channels: [
      ...model.channels,
      {
        ...namedEntry(model.channels, input),
        allowedResourceIds: input.allowedResourceIds?.slice(),
      },
    ],
  };
}

export function addAccessMethod(model: QuestModel, input: AccessMethod): QuestModel {
  return {
    ...model,
    accessMethods: [...model.accessMethods, namedEntry(model.accessMethods, input)],
  };
}

export function addAccess(model: QuestModel, activityId: Id, input: Access): QuestModel {
  const activity = getActivity(model, activityId);
  ensureNewId(
    model.activities.flatMap(item => item.accesses),
    input.id
  );
  const label = input.label?.trim() || undefined;
  requireRule(
    label || input.channelId || input.accessMethodId,
    "invalid",
    "Identifica el acceso mediante un nombre, canal o forma de acceso."
  );
  const channel = model.channels.find(item => item.id === input.channelId);
  requireRule(
    !input.channelId || (channel && !channel.retired),
    "not-found",
    "Canal no disponible."
  );
  requireRule(
    !input.accessMethodId ||
      model.accessMethods.some(item => item.id === input.accessMethodId && !item.retired),
    "not-found",
    "Forma de acceso no disponible."
  );
  validateResources(model, input.allowedResourceIds);
  requireRule(
    !channel?.allowedResourceIds ||
      !input.allowedResourceIds ||
      input.allowedResourceIds.every(id => channel.allowedResourceIds!.includes(id)),
    "incompatible",
    "El acceso habilita recursos no compatibles con el canal."
  );
  return replaceActivity(model, {
    ...activity,
    accesses: [
      ...activity.accesses,
      { ...input, label, allowedResourceIds: input.allowedResourceIds?.slice() },
    ],
  });
}

export function addContent(model: QuestModel, activityId: Id, input: Content): QuestModel {
  const activity = getActivity(model, activityId);
  ensureNewId(activity.contents, input.id);
  return replaceActivity(model, {
    ...activity,
    contents: [...activity.contents, { ...input, title: requireText(input.title, "Contenido") }],
  });
}

/** Retire instead of deleting references that have meaning in past executions. */
export function retireAccess(model: QuestModel, activityId: Id, accessId: Id): QuestModel {
  const activity = getActivity(model, activityId);
  requireRule(
    activity.accesses.some(access => access.id === accessId),
    "not-found",
    "Acceso no encontrado."
  );
  requireRule(
    !activity.journeys.some(
      journey => isScheduled(journey) && journey.context.accessId === accessId
    ),
    "in-use",
    "Cambia el acceso o pausa el recorrido antes de retirarlo."
  );
  return {
    ...replaceActivity(model, {
      ...activity,
      accesses: activity.accesses.map(access =>
        access.id === accessId ? { ...access, retired: true } : access
      ),
    }),
    queue: model.queue.map(entry =>
      entry.activityId === activityId && entry.preferredContext?.accessId === accessId
        ? { ...entry, preferredContext: undefined }
        : entry
    ),
  };
}

export function retireContent(model: QuestModel, activityId: Id, contentId: Id): QuestModel {
  const activity = getActivity(model, activityId);
  requireRule(
    activity.contents.some(content => content.id === contentId),
    "not-found",
    "Contenido no encontrado."
  );
  requireRule(
    !activity.journeys.some(
      journey =>
        isScheduled(journey) &&
        journey.scope.kind === "content" &&
        journey.scope.contentId === contentId
    ),
    "in-use",
    "Pausa el recorrido antes de retirar este contenido."
  );
  return replaceActivity(model, {
    ...activity,
    contents: activity.contents.map(content =>
      content.id === contentId ? { ...content, retired: true } : content
    ),
  });
}

/** Re-enable a historical catalogue entry without recreating its identity. */
export function restoreAccess(model: QuestModel, activityId: Id, accessId: Id): QuestModel {
  const activity = getActivity(model, activityId);
  requireRule(
    activity.accesses.some(access => access.id === accessId),
    "not-found",
    "Acceso no encontrado."
  );
  const restored = replaceActivity(model, {
    ...activity,
    accesses: activity.accesses.map(access =>
      access.id === accessId ? { ...access, retired: false } : access
    ),
  });
  validateContext(restored, getActivity(restored, activityId), { accessId });
  return restored;
}

export function restoreContent(model: QuestModel, activityId: Id, contentId: Id): QuestModel {
  const activity = getActivity(model, activityId);
  requireRule(
    activity.contents.some(content => content.id === contentId),
    "not-found",
    "Contenido no encontrado."
  );
  return replaceActivity(model, {
    ...activity,
    contents: activity.contents.map(content =>
      content.id === contentId ? { ...content, retired: false } : content
    ),
  });
}

/** Explicitly allow a resource on a restricted channel. Unrestricted channels stay unrestricted. */
export function enableChannelResource(
  model: QuestModel,
  channelId: Id,
  resourceId: Id
): QuestModel {
  const channel = model.channels.find(item => item.id === channelId);
  requireRule(channel && !channel.retired, "not-found", "Canal no disponible.");
  validateResources(model, [resourceId]);
  if (!channel.allowedResourceIds || channel.allowedResourceIds.includes(resourceId)) return model;
  return {
    ...model,
    channels: model.channels.map(item =>
      item.id === channelId
        ? {
            ...item,
            allowedResourceIds: [...channel.allowedResourceIds!, resourceId],
          }
        : item
    ),
  };
}
