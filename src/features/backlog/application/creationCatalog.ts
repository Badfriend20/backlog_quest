import type { CreationCatalog, CreateCatalogEntry } from "../../../shared/kernel/creationDraft";
import { nextGeneratedId, normalize } from "../../../shared/kernel/questSelectors";
import {
  addAccessMethod,
  addChannel,
  addResource,
  enableChannelResource,
} from "../domain/model/catalog";
import { emptyModel, type QuestModel } from "../domain/model/model";
import { requireRule, requireText } from "../domain/model/rules";

/** Only catalogue data is projected. Old missions and histories are not converted here. */
export function catalogModel(catalog: CreationCatalog): QuestModel {
  return {
    ...emptyModel(),
    resources: catalog.resources.map(resource => ({
      id: resource.id,
      name: resource.name,
      kind: resource.kind,
      notes: resource.notes,
      cover: resource.cover,
      retired: !resource.active,
    })),
    channels: catalog.channels.map(channel => ({
      id: channel.id,
      name: channel.name,
      cover: channel.cover,
      retired: !channel.active,
      allowedResourceIds: channel.compatibleResourceIds,
    })),
    accessMethods: catalog.accessMethods.map(name => ({ id: name, name })),
  };
}

function sameName(first: string, second: string) {
  return normalize(first.trim()) === normalize(second.trim());
}

function selectChannel(catalog: CreationCatalog, name: string) {
  const existing = catalog.channels.find(channel => sameName(channel.name, name));
  if (existing) {
    requireRule(
      existing.active,
      "retired",
      "Este canal está retirado. Elige otro o reactívalo en el catálogo."
    );
    return { catalog, id: existing.id, name: existing.name };
  }
  const id = nextGeneratedId(
    "platform-",
    catalog.channels.map(channel => channel.id)
  );
  const model = addChannel(catalogModel(catalog), { id, name });
  const channel = model.channels.at(-1)!;
  return {
    catalog: {
      ...catalog,
      channels: [...catalog.channels, { id, name: channel.name, active: true }],
    },
    id,
    name: channel.name,
  };
}

function selectMethod(catalog: CreationCatalog, name: string) {
  const existing = catalog.accessMethods.find(method => sameName(method, name));
  if (existing) return { catalog, id: existing, name: existing };
  const model = addAccessMethod(catalogModel(catalog), { id: name, name });
  const method = model.accessMethods.at(-1)!;
  return {
    catalog: { ...catalog, accessMethods: [...catalog.accessMethods, method.name] },
    id: method.id,
    name: method.name,
  };
}

function selectResource(catalog: CreationCatalog, name: string, channelId?: string) {
  const existing = catalog.resources.find(resource => sameName(resource.name, name));
  requireRule(
    !existing || existing.active,
    "retired",
    "Este recurso está retirado. Elige otro o reactívalo en el catálogo."
  );
  const id =
    existing?.id ??
    nextGeneratedId(
      "D",
      catalog.resources.map(resource => resource.id)
    );
  let model = catalogModel(catalog);
  if (!existing) model = addResource(model, { id, name });
  if (channelId) model = enableChannelResource(model, channelId, id);
  const resource = model.resources.find(item => item.id === id)!;
  const channels = catalog.channels.map(channel => {
    const updated = model.channels.find(item => item.id === channel.id)!;
    return { ...channel, compatibleResourceIds: updated.allowedResourceIds };
  });
  return {
    catalog: {
      ...catalog,
      channels,
      resources: existing
        ? catalog.resources
        : [
            ...catalog.resources,
            {
              id,
              name: resource.name,
              active: true,
              kind: "device",
              priority: "Media",
              notes: "",
            },
          ],
    },
    id,
    name: resource.name,
  };
}

/** The explicit "create and link resource" action also enables it for a restricted channel. */
export const createCatalogEntry: CreateCatalogEntry = (catalog, kind, rawName, channelId) => {
  const name = requireText(rawName, "Nombre");
  if (kind === "channel") return selectChannel(catalog, name);
  if (kind === "accessMethod") return selectMethod(catalog, name);
  return selectResource(catalog, name, channelId);
};

const same = (left: unknown, right: unknown) => JSON.stringify(left) === JSON.stringify(right);

/** Reject edits/deletions leaked from a different catalogue workflow; replay allowed additions. */
export function validateCatalogDraft(original: CreationCatalog, staged: CreationCatalog) {
  let model = catalogModel(original);
  for (const old of original.resources)
    requireRule(
      same(
        old,
        staged.resources.find(resource => resource.id === old.id)
      ),
      "conflict",
      "La creación no puede editar recursos existentes."
    );
  for (const resource of staged.resources)
    if (!original.resources.some(item => item.id === resource.id))
      model = addResource(model, {
        id: resource.id,
        name: resource.name,
        retired: !resource.active,
      });

  for (const name of original.accessMethods)
    requireRule(
      staged.accessMethods.includes(name),
      "conflict",
      "La creación no puede eliminar formas de acceso."
    );
  for (const name of staged.accessMethods)
    if (!original.accessMethods.includes(name)) model = addAccessMethod(model, { id: name, name });

  for (const channel of staged.channels)
    model = validateChannelDraft(
      model,
      channel,
      original.channels.find(item => item.id === channel.id)
    );
  for (const old of original.channels)
    requireRule(
      staged.channels.some(channel => channel.id === old.id),
      "conflict",
      "La creación no puede eliminar canales."
    );
}

function validateChannelDraft(
  model: QuestModel,
  channel: CreationCatalog["channels"][number],
  old?: CreationCatalog["channels"][number]
) {
  if (!old) {
    return addChannel(model, {
      id: channel.id,
      name: channel.name,
      retired: !channel.active,
      allowedResourceIds: channel.compatibleResourceIds,
    });
  }
  requireRule(
    same(old, { ...channel, compatibleResourceIds: old.compatibleResourceIds }),
    "conflict",
    "La creación no puede editar canales existentes."
  );
  if (old.compatibleResourceIds === undefined) {
    requireRule(
      channel.compatibleResourceIds === undefined,
      "conflict",
      "No se permite restringir un canal desde el alta."
    );
    return model;
  }
  requireRule(
    channel.compatibleResourceIds &&
      old.compatibleResourceIds.every(id => channel.compatibleResourceIds!.includes(id)),
    "conflict",
    "No se puede quitar compatibilidad durante el alta."
  );
  for (const id of channel.compatibleResourceIds.filter(
    id => !old.compatibleResourceIds!.includes(id)
  ))
    model = enableChannelResource(model, channel.id, id);
  return model;
}
