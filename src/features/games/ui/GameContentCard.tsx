import type { ContentType, ActivityContent } from "../../../shared/kernel/quest";
import { Button, FormGrid, ReorderControls } from "../../../shared/ui";
import { EditableRelationCard } from "./EditableRelationCard";
import { useVocabulary, capitalizeTerm, activityStatusLabel } from "../../../shared/vocabulary";
import type { GameEditorController } from "./useGameEditor";

const CONTENT_TYPES: Array<{ value: ContentType; label: string }> = [
  { value: "campaign", label: "Principal" },
  { value: "dlc", label: "Complemento" },
  { value: "replay", label: "Repetición" },
  { value: "custom", label: "Personalizado" },
];

export function GameContentCard({
  content,
  index,
  total,
  editor,
  onDirectCancel,
}: {
  content: ActivityContent;
  index: number;
  total: number;
  editor: GameEditorController;
  onDirectCancel?: () => void;
}) {
  const terms = useVocabulary();
  const {
    editingContentId,
    beginContentEdit,
    saveContentEdit,
    discardContentEdit,
    updateContent,
    removeContent,
    moveContent,
    duplicateContent,
  } = editor;
  const editing = editingContentId === content.id;
  const linked =
    editor.draft?.playthroughs.some(play => play.contentId === content.id) ||
    editor.editorData?.missions.some(
      mission => mission.gameId === editor.draft?.id && mission.contentId === content.id
    );
  const statuses = {
    "not-started": "Pendiente",
    active: "En curso",
    paused: "Pausado",
    finished: "Terminado",
    completed: "Completado",
    abandoned: "Abandonado",
  };
  const typeLabel =
    content.type === "replay"
      ? capitalizeTerm(terms.repetition)
      : (CONTENT_TYPES.find(option => option.value === content.type)?.label ?? content.type);

  return (
    <EditableRelationCard
      editing={editing}
      editDisabled={Boolean(editingContentId) && !editing}
      identifier={content.id}
      title={content.title || `${capitalizeTerm(terms.content)} sin nombre`}
      badges={
        <>
          <span>{typeLabel}</span>
          <span>{activityStatusLabel(statuses[content.status], terms)}</span>
        </>
      }
      itemLabel={terms.content}
      deleteMessage={`Se eliminará ${content.title || content.id} del catálogo. Las ${terms.missions} y ${terms.journeys} conservarán su descripción histórica sin quedar bloqueados.`}
      onEdit={() => beginContentEdit(content.id)}
      onRemove={() => removeContent(content.id)}
      onSave={saveContentEdit}
      saveDisabled={!content.title.trim()}
      saveLabel={editor.directAdd ? "Guardar y cerrar" : "Listo"}
      discardLabel="Descartar"
      canRemove={!editor.directAdd && !linked}
      onDiscard={onDirectCancel ?? discardContentEdit}
      summary={
        <>
          {content.notes && <p className="copy-summary-notes">{content.notes}</p>}
          {linked && (
            <small>Este contenido conserva historial; no se puede eliminar desde el editor.</small>
          )}
          <Button
            size="compact"
            disabled={Boolean(editingContentId)}
            onClick={() => duplicateContent(content.id)}
          >
            Duplicar {terms.content}
          </Button>
          <ReorderControls
            upDisabled={index === 0 || Boolean(editingContentId)}
            downDisabled={index === total - 1 || Boolean(editingContentId)}
            onMoveUp={() => moveContent(content.id, -1)}
            onMoveDown={() => moveContent(content.id, 1)}
          />
        </>
      }
      editor={
        <FormGrid $compact>
          <label className="wide-field">
            <span>Nombre · {terms.content}</span>
            <input
              required
              value={content.title}
              placeholder={`Título · ${terms.content}`}
              onChange={event => updateContent(content.id, { title: event.target.value })}
            />
          </label>
          <label>
            <span>Tipo</span>
            <select
              value={content.type}
              onChange={event =>
                updateContent(content.id, {
                  type: event.target.value as ContentType,
                })
              }
            >
              {CONTENT_TYPES.filter(
                option => option.value !== "replay" || content.type === "replay"
              ).map(option => (
                <option key={option.value} value={option.value}>
                  {option.value === "replay" ? capitalizeTerm(terms.repetition) : option.label}
                </option>
              ))}
            </select>
          </label>
          <label className="wide-field">
            <span>Notas</span>
            <textarea
              rows={2}
              value={content.notes}
              onChange={event => updateContent(content.id, { notes: event.target.value })}
            />
          </label>
        </FormGrid>
      }
    />
  );
}
