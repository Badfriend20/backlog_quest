import { useState } from "react";
import type { ReactNode } from "react";
import {
  Button,
  ConfirmationModal,
  RelationActions,
  RelationBadges,
  RelationCard,
  RelationHeader,
} from "../../../shared/ui";

export function EditableRelationCard({
  editing,
  identifier,
  title,
  badges,
  summary,
  editor,
  itemLabel,
  deleteMessage,
  onEdit,
  onRemove,
  onSave,
  onDiscard,
  saveDisabled = false,
  saveHint,
  editDisabled = false,
  saveLabel = "Guardar y cerrar",
  discardLabel = "Cerrar sin guardar",
  canRemove = true,
}: {
  editing: boolean;
  identifier: string;
  title: ReactNode;
  badges?: ReactNode;
  summary: ReactNode;
  editor: ReactNode;
  itemLabel: string;
  deleteMessage: string;
  onEdit(): void;
  onRemove(): void;
  onSave(): void;
  onDiscard(): void;
  saveDisabled?: boolean;
  saveHint?: string;
  editDisabled?: boolean;
  saveLabel?: string;
  discardLabel?: string;
  canRemove?: boolean;
}) {
  const [confirmingRemoval, setConfirmingRemoval] = useState(false);

  function confirmRemoval() {
    setConfirmingRemoval(false);
    onRemove();
  }

  return (
    <>
      <RelationCard $editing={editing} data-reorder-id={identifier}>
        <RelationHeader>
          <div>
            <strong>{title}</strong>
          </div>
          {badges && <RelationBadges>{badges}</RelationBadges>}
        </RelationHeader>

        {editing ? editor : summary}

        {editing && saveDisabled && saveHint && <output>{saveHint}</output>}
        <RelationActions $split={editing}>
          {editing ? (
            <>
              {canRemove && (
                <Button variant="danger" size="compact" onClick={() => setConfirmingRemoval(true)}>
                  Eliminar {itemLabel}
                </Button>
              )}
              <div className="relation-save-actions">
                <Button size="compact" onClick={onDiscard}>
                  {discardLabel}
                </Button>
                <Button variant="primary" size="compact" disabled={saveDisabled} onClick={onSave}>
                  {saveLabel}
                </Button>
              </div>
            </>
          ) : (
            <Button size="compact" disabled={editDisabled} onClick={onEdit}>
              Editar {itemLabel}
            </Button>
          )}
        </RelationActions>
      </RelationCard>

      {confirmingRemoval && (
        <ConfirmationModal
          title={`Eliminar ${itemLabel}`}
          message={deleteMessage}
          confirmLabel={`Eliminar ${itemLabel}`}
          onConfirm={confirmRemoval}
          onClose={() => setConfirmingRemoval(false)}
        />
      )}
    </>
  );
}
