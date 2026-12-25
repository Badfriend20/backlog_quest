import type { ActivityVariant, CrossCopyProgress, QuestData } from "../../../shared/kernel/quest";
import {
  compatibleResourceIds,
  copyDeviceIds,
  CROSS_COPY_PROGRESS_HELP,
  CROSS_COPY_PROGRESS_OPTIONS,
  getSlotLabel,
} from "../../../shared/kernel/questSelectors";
import { FormGrid, HelpTooltip, InlineCreateField } from "../../../shared/ui";
import { DeviceMultiSelect } from "../../devices";
import { capitalizeTerm, useVocabulary } from "../../../shared/vocabulary";
import type { GameEditorController } from "./useGameEditor";

export function CopyAccessFields({
  data,
  copy,
  editor,
}: {
  data: QuestData;
  copy: ActivityVariant;
  editor: GameEditorController;
}) {
  const terms = useVocabulary();
  const selected = copyDeviceIds(data, copy);
  const ownership =
    data.catalogs.ownership.includes(copy.ownership) || !copy.ownership
      ? data.catalogs.ownership
      : [copy.ownership, ...data.catalogs.ownership];
  return (
    <FormGrid $compact>
      <p className="wide-field">
        Identifica el acceso con {terms.channel} o {terms.accessMethod}. Los demás datos son
        opcionales.
      </p>
      <label>
        <span>{capitalizeTerm(terms.channel)}</span>
        <select
          value={copy.platformId ?? ""}
          onChange={event => editor.updateCopyPlatform(copy.id, event.target.value)}
        >
          <option value="">Sin especificar</option>
          {editor.copyPlatforms.map(platform => (
            <option
              key={platform.id}
              value={platform.id}
              disabled={!platform.active && copy.platformId !== platform.id}
            >
              {platform.name}
            </option>
          ))}
        </select>
      </label>
      <InlineCreateField
        buttonLabel={`+ Crear ${terms.channel}`}
        inputLabel={`Nombre · ${terms.channel}`}
        placeholder={`Nombre de ${terms.channel}`}
        onCreate={name => editor.addCopyPlatform(copy.id, name)}
      />
      <label>
        <span>{capitalizeTerm(terms.accessMethod)}</span>
        <select
          value={copy.ownership}
          onChange={event => editor.updateCopy(copy.id, { ownership: event.target.value })}
        >
          <option value="">Sin especificar</option>
          {ownership.map(item => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </label>
      <InlineCreateField
        buttonLabel={`+ Crear ${terms.accessMethod}`}
        inputLabel={`Nombre · ${terms.accessMethod}`}
        placeholder={`Nombre de ${terms.accessMethod}`}
        onCreate={name => editor.addCopyMethod(copy.id, name)}
      />
      <div className="field-block wide-field">
        <span>{capitalizeTerm(terms.resources)} (opcional)</span>
        <DeviceMultiSelect
          data={data}
          selectedIds={selected}
          allowedIds={compatibleResourceIds(data, copy.platformId)}
          onChange={ids => editor.updateCopyDevices(copy.id, ids)}
        />
        <InlineCreateField
          buttonLabel={`+ Crear y vincular ${terms.resource}`}
          inputLabel={`Nombre · ${terms.resource}`}
          placeholder={`Nombre de ${terms.resource}`}
          onCreate={name => editor.addCopyResource(copy.id, name)}
        />
        <small>
          {copy.platformId
            ? `El recurso agregado quedará habilitado para ${copy.library} y seleccionado en esta relación.`
            : "Puedes dejar la selección vacía."}{" "}
          Al cambiar de canal se deseleccionan los recursos incompatibles. Los cambios se guardan
          juntos.
        </small>
      </div>
      <label className="wide-field">
        <span>Notas (opcional)</span>
        <textarea
          rows={2}
          value={copy.notes}
          onChange={event => editor.updateCopy(copy.id, { notes: event.target.value })}
        />
      </label>
      <details className="wide-field">
        <summary>Opciones avanzadas</summary>
        <FormGrid $compact>
          <label>
            <span>Estado · {terms.variant}</span>
            <input
              value={copy.status}
              onChange={event => editor.updateCopy(copy.id, { status: event.target.value })}
            />
          </label>
          <label>
            <span>Prioridad</span>
            <select
              value={copy.priority}
              onChange={event => editor.updateCopy(copy.id, { priority: event.target.value })}
            >
              {data.catalogs.priorities.map(item => (
                <option key={item.id}>{item.label}</option>
              ))}
            </select>
          </label>
          <label>
            <span>Sesión ideal</span>
            <select
              value={copy.idealSession}
              onChange={event => editor.updateCopy(copy.id, { idealSession: event.target.value })}
            >
              {["first", "second", "secondary", "flexible"].map(id => (
                <option key={id}>{getSlotLabel(data, id)}</option>
              ))}
            </select>
          </label>
          <label>
            <HelpTooltip
              label={`Progreso entre ${terms.variants}`}
              tooltip={CROSS_COPY_PROGRESS_HELP}
            />
            <select
              value={copy.crossCopyProgress}
              onChange={event =>
                editor.updateCopy(copy.id, {
                  crossCopyProgress: event.target.value as CrossCopyProgress,
                })
              }
            >
              {CROSS_COPY_PROGRESS_OPTIONS.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </FormGrid>
      </details>
    </FormGrid>
  );
}
