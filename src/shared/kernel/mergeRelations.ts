import type { Activity, QuestData } from "./quest";
function addUnique<T extends { id: string }>(
  local: T[],
  source: T[],
  forbidden: Set<string>,
  kind: string
): T[] {
  const ids = new Set(local.map(item => item.id));
  const additions: T[] = [];
  for (const item of source) {
    if (ids.has(item.id)) continue;
    if (forbidden.has(item.id))
      throw new Error("ID de " + kind + " pertenece a otra actividad: " + item.id);
    ids.add(item.id);
    additions.push(structuredClone(item));
  }
  return [...local, ...additions];
}
function validateCopies(data: QuestData, destination: Activity, copies: Activity["copies"]) {
  const resources = new Set(data.platforms.map(item => item.id));
  const channels = new Set(data.catalogs.platforms.map(item => item.id));
  for (const copy of copies.filter(item => !destination.copies.some(old => old.id === item.id))) {
    if (copy.platformId && !channels.has(copy.platformId))
      throw new Error("La modalidad usa un canal que falta en el destino.");
    if (copy.deviceIds?.some(id => !resources.has(id)))
      throw new Error("La modalidad usa un recurso que falta en el destino.");
  }
}
function validateJourneys(
  destination: Activity,
  playthroughs: Activity["playthroughs"],
  copies: Activity["copies"],
  contents: Activity["contents"]
) {
  for (const play of playthroughs.filter(
    item => !destination.playthroughs.some(old => old.id === item.id)
  )) {
    if (!play.finishedAt && !["Terminado", "Completado", "Abandonado"].includes(play.status))
      throw new Error("Solo se agregan recorridos cerrados.");
    if (play.copyId && !copies.some(copy => copy.id === play.copyId))
      throw new Error("Selecciona también la modalidad del recorrido.");
    if (play.contentId && !contents.some(content => content.id === play.contentId))
      throw new Error("Selecciona también el contenido del recorrido.");
  }
}
export function mergeRelationAdditions(
  data: QuestData,
  destination: Activity,
  source: Activity,
  fields: { contents: boolean; copies: boolean; playthroughs: boolean }
): Partial<Activity> {
  const other = data.games.filter(game => game.id !== destination.id);
  const contents = fields.contents
    ? addUnique(destination.contents, source.contents, new Set(), "contenido")
    : destination.contents;
  const copies = fields.copies
    ? addUnique(
        destination.copies,
        source.copies,
        new Set(other.flatMap(game => game.copies.map(copy => copy.id))),
        "modalidad"
      )
    : destination.copies;
  const playthroughs = fields.playthroughs
    ? addUnique(
        destination.playthroughs,
        source.playthroughs,
        new Set(other.flatMap(game => game.playthroughs.map(play => play.id))),
        "recorrido"
      )
    : destination.playthroughs;
  validateCopies(data, destination, copies);
  validateJourneys(destination, playthroughs, copies, contents);
  return { contents, copies, playthroughs };
}
