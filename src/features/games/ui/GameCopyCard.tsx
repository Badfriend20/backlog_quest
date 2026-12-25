import type { QuestData, ActivityVariant } from "../../../shared/kernel/quest";
import { copyDeviceLabel, crossCopyProgressLabel } from "../../../shared/kernel/questSelectors";
import { Button, RelationSummaryGrid, ReorderControls } from "../../../shared/ui";
import { EditableRelationCard } from "./EditableRelationCard";
import { CopyAccessFields } from "./CopyAccessFields";
import type { GameEditorController } from "./useGameEditor";
import { activityStatusLabel, capitalizeTerm, useVocabulary } from "../../../shared/vocabulary";

export function GameCopyCard({
  data,
  copy,
  editor,
  onDirectCancel,
}: {
  data: QuestData;
  copy: ActivityVariant;
  editor: GameEditorController;
  onDirectCancel?: () => void;
}) {
  const terms = useVocabulary();
  const {
    draft,
    editingCopyId,
    beginCopyEdit,
    saveCopyEdit,
    discardCopyEdit,
    missionCopyIds,
    removeCopy,
    duplicateCopy,
    moveCopy,
  } = editor;
  const editing = editingCopyId === copy.id;
  const index = draft.copies.findIndex(item => item.id === copy.id);
  const usedByMission = missionCopyIds.has(copy.id);
  const linked = draft.playthroughs.filter(play => play.copyId === copy.id).length;

  return (
    <EditableRelationCard
      editing={editing}
      editDisabled={Boolean(editingCopyId) && !editing}
      identifier={copy.id}
      title={copy.library || copy.ownership || `Nueva ${terms.variant}`}
      badges={
        <>
          {usedByMission && <span>EN MISIÓN</span>}
          {linked > 0 && (
            <span>
              {linked} {(linked === 1 ? terms.journey : terms.journeys).toUpperCase()}
            </span>
          )}
        </>
      }
      itemLabel={terms.variant}
      deleteMessage={`Se eliminará: ${terms.variant} ${copy.library || copy.id}. Se conservará el historial de ${terms.missions} y ${terms.journeys}.`}
      onEdit={() => beginCopyEdit(copy.id)}
      onRemove={() => removeCopy(copy.id)}
      onSave={saveCopyEdit}
      saveDisabled={!copy.platformId && !copy.ownership.trim()}
      saveHint={`Selecciona ${terms.channel} o ${terms.accessMethod} para guardar esta ${terms.variant}.`}
      saveLabel={editor.directAdd ? "Guardar y cerrar" : "Listo"}
      discardLabel="Descartar"
      canRemove={!editor.directAdd && !usedByMission && !linked}
      onDiscard={onDirectCancel ?? discardCopyEdit}
      summary={
        <>
          <RelationSummaryGrid>
            <div>
              <dt>{capitalizeTerm(terms.accessMethod)}</dt>
              <dd>{copy.ownership}</dd>
            </div>
            <div>
              <dt>{capitalizeTerm(terms.resources)}</dt>
              <dd>{copyDeviceLabel(data, copy)}</dd>
            </div>
            <div>
              <dt>Estado</dt>
              <dd>{activityStatusLabel(copy.status, terms)}</dd>
            </div>
            <div>
              <dt>Prioridad</dt>
              <dd>{copy.priority}</dd>
            </div>
            <div>
              <dt>Sesión ideal</dt>
              <dd>{copy.idealSession}</dd>
            </div>
            <div>
              <dt>Progreso entre {terms.variants}</dt>
              <dd>{crossCopyProgressLabel(copy.crossCopyProgress)}</dd>
            </div>
          </RelationSummaryGrid>
          {copy.notes && <p className="copy-summary-notes">{copy.notes}</p>}
          {(usedByMission || linked > 0) && (
            <small>Esta relación conserva historial; no se puede eliminar desde el editor.</small>
          )}
          <ReorderControls
            upDisabled={index === 0 || Boolean(editingCopyId)}
            downDisabled={index === draft.copies.length - 1 || Boolean(editingCopyId)}
            onMoveUp={() => moveCopy(copy.id, -1)}
            onMoveDown={() => moveCopy(copy.id, 1)}
          />
          <Button
            size="compact"
            disabled={Boolean(editingCopyId)}
            onClick={() => duplicateCopy(copy.id)}
          >
            Duplicar {terms.variant}
          </Button>
        </>
      }
      editor={<CopyAccessFields data={data} copy={copy} editor={editor} />}
    />
  );
}
