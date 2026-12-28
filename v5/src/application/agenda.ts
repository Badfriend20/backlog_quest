import type { Agenda, AgendaPreset, SlotProfile } from "../domain/model";
import { agendaConflicts, assertAgendaAvailable } from "../domain/agenda";
import { activityOf, editActive } from "./core";
import { invalid } from "./commands";
import type { Workspace } from "./workspace";

export const saveAgenda = (
  w: Workspace,
  aid: string,
  rid: string,
  agenda: Agenda | null,
  replaceIds: string[] = []
) =>
  editActive(w, s => {
    const run =
      activityOf(s, aid).executions.find(r => r.id === rid) ?? invalid("No existe la ejecución.");
    if (run.state === "closed") invalid("La agenda histórica no se edita desde Plan.");
    if (!agenda) {
      delete run.agenda;
      return;
    }
    if (run.state !== "paused") {
      const conflicts = agendaConflicts(s, rid, agenda);
      if (conflicts.some(x => !replaceIds.includes(x.run.id)))
        invalid("Hay conflictos de agenda; confirma el reemplazo o elige otra franja.");
      for (const c of conflicts) delete c.run.agenda;
    }
    const slotIds = new Set([...agenda.recurrences, ...agenda.exceptions].map(x => x.slotId));
    if ([...slotIds].some(i => !s.catalogs.slots.some(x => x.id === i && !x.retired)))
      invalid("Elige franjas activas.");
    run.agenda = structuredClone(agenda);
    if (run.state !== "planned" && run.snapshot)
      run.snapshot.slotNames = s.catalogs.slots
        .filter(x => slotIds.has(x.id))
        .map(x => ({ slotId: x.id, label: x.name }));
    if (run.state !== "paused") assertAgendaAvailable(s, run);
  });
export const saveSlotProfile = (w: Workspace, profile: SlotProfile) =>
  editActive(w, s => {
    const p = s.settings.planning ?? {};
    p.slotProfiles = [...(p.slotProfiles ?? []).filter(x => x.id !== profile.id), profile];
    p.preferredSlotProfileId = profile.id;
    s.settings.planning = p;
  });
export const saveAgendaPreset = (w: Workspace, preset: AgendaPreset) =>
  editActive(w, s => {
    const p = s.settings.presets ?? {};
    p.agendas = [...(p.agendas ?? []).filter(x => x.id !== preset.id), preset];
    s.settings.presets = p;
  });
