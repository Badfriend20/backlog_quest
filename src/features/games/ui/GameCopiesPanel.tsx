import type { QuestData } from "../../../shared/kernel/quest";
import { quickCopyKey, quickCopyLabel } from "../../../shared/kernel/questSelectors";
import { Button, EmptyState, Eyebrow, Stack } from "../../../shared/ui";
import { GameCopyCard } from "./GameCopyCard";
import type { GameEditorController } from "./useGameEditor";
import { useVocabulary, capitalizeTerm as capitalizeFirst } from "../../../shared/vocabulary";

export function GameCopiesPanel({
  data,
  editor,
  onDirectCancel,
}: {
  data: QuestData;
  editor: GameEditorController;
  onDirectCancel?: () => void;
}) {
  const terms = useVocabulary();
  const { draft, setShowQuickOptions, quickPresets, addBlankCopy, addCopyFromPreset } = editor;
  if (editor.directAdd) {
    const copy = draft.copies.find(item => item.id === editor.editingCopyId);
    return copy ? (
      <GameCopyCard data={data} copy={copy} editor={editor} onDirectCancel={onDirectCancel} />
    ) : null;
  }
  return (
    <Stack as="section" className="editor-panel">
      <div className="relation-toolbar">
        <div>
          <h3>
            {capitalizeFirst(terms.variants)} · {draft.title || terms.activity}
          </h3>
          <p>Registra cómo puedes acceder a {terms.activity}. No es necesario hacerlo ahora.</p>
        </div>
        <div>
          <Button variant="primary" disabled={Boolean(editor.editingCopyId)} onClick={addBlankCopy}>
            + Agregar {terms.variant}
          </Button>
        </div>
      </div>
      <section className="quick-add-section">
        <div className="quick-add-heading">
          <div>
            <Eyebrow>AGREGADO RÁPIDO</Eyebrow>
            <h3>Configuraciones usadas recientemente</h3>
            <p>Agrega una configuración conocida al borrador con un toque.</p>
          </div>
          <Button
            size="compact"
            disabled={Boolean(editor.editingCopyId)}
            onClick={() => setShowQuickOptions(true)}
          >
            Configurar
          </Button>
        </div>
        <div className="quick-add-grid">
          {quickPresets.map(preset => {
            const alreadyAdded = draft.copies.some(
              copy => quickCopyKey(copy.library, copy.ownership, copy.platformId) === preset.key
            );
            return (
              <button
                type="button"
                className="quick-add-button"
                key={preset.key}
                disabled={alreadyAdded || Boolean(editor.editingCopyId)}
                onClick={() => addCopyFromPreset(preset)}
              >
                + {quickCopyLabel(preset, data.preferences.ownershipDisplayRules)}
                {alreadyAdded && <small>Ya agregada</small>}
              </button>
            );
          })}
          {!quickPresets.length && (
            <EmptyState>
              Registra {terms.variant} o configura una opción para crear tus primeros accesos
              rápidos.
            </EmptyState>
          )}
        </div>
      </section>
      {!draft.copies.length && (
        <EmptyState>
          No hay {terms.variants}. Puedes agregar una ahora o guardar y hacerlo después.
        </EmptyState>
      )}
      <div className="relation-card-list">
        {draft.copies
          .filter(copy => !editor.editingCopyId || copy.id === editor.editingCopyId)
          .map(copy => (
            <GameCopyCard key={copy.id} data={data} copy={copy} editor={editor} />
          ))}
      </div>
    </Stack>
  );
}
