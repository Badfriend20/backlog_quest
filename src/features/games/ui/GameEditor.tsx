import { useState, useId } from "react";
import { ActivityTemplateTools } from "./ActivityTemplateTools";
import type { GameEditorProps } from "./gameEditorTypes";
import { Button, Modal, ModalActions } from "../../../shared/ui";
import { QuickCopyModal } from "./QuickCopyModal";
import { GameGeneralPanel } from "./GameGeneralPanel";
import { GameCopiesPanel } from "./GameCopiesPanel";
import { GamePlaythroughsPanel } from "./GamePlaythroughsPanel";
import { useGameEditor } from "./useGameEditor";
import { GamesScope } from "./GamesStyles";
import { capitalizeTerm, useVocabulary } from "../../../shared/vocabulary";

export function GameEditor({
  game,
  data,
  missionIntent,
  onClose,
  onSave,
  onCopyPlatformsChange,
  onResolveMissionRelation,
  onRemoveContent,
  onRemoveCopy,
  onRemovePlaythrough,
  onPreferencesChange,
}: GameEditorProps) {
  const terms = useVocabulary();
  const tabsId = useId();
  const [advanced, setAdvanced] = useState(Boolean(game || missionIntent));
  const editor = useGameEditor({
    game,
    data,
    missionIntent,
    onSave,
    onCopyPlatformsChange,
    onResolveMissionRelation,
    onRemoveContent,
    onRemoveCopy,
    onRemovePlaythrough,
  });
  const {
    isNew,
    draft,
    tab,
    setTab,
    submit,
    showQuickOptions,
    setShowQuickOptions,
    quickPresets,
    existingQuickKeys,
    addCopyFromPreset,
  } = editor;
  const [initialDraft] = useState(() => JSON.stringify(editor.draft));
  const dirty = game
    ? JSON.stringify(draft) !== JSON.stringify(game)
    : JSON.stringify(draft) !== initialDraft;
  const relationEditing = Boolean(
    editor.editingContentId || editor.editingCopyId || editor.editingPlaythroughId
  );
  const confirmClose = () => !dirty || window.confirm("¿Salir sin guardar los cambios pendientes?");
  return (
    <GamesScope>
      <Modal
        title={isNew ? `Agregar ${terms.activity}` : draft.title}
        eyebrow={isNew ? "NUEVO REGISTRO" : draft.id}
        onClose={onClose}
        canClose={confirmClose}
        dirty={dirty}
      >
        <form onSubmit={submit}>
          {isNew && !advanced && (
            <div className="editor-panel">
              <label>
                Nombre
                <input
                  required
                  value={draft.title}
                  onChange={e => editor.patch("title", e.target.value)}
                  placeholder={`Nombre de ${terms.activity}`}
                />
              </label>
              <label>
                Notas
                <textarea
                  value={draft.notes}
                  onChange={e => editor.patch("notes", e.target.value)}
                />
              </label>
              <Button onClick={() => setAdvanced(true)}>Edición avanzada</Button>
              <ModalActions className="editor-save-bar">
                <Button
                  onClick={() => {
                    if (confirmClose()) onClose();
                  }}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  disabled={relationEditing || !draft.title.trim()}
                >
                  Crear
                </Button>
              </ModalActions>
            </div>
          )}
          {!missionIntent && onPreferencesChange && !relationEditing && (
            <ActivityTemplateTools
              data={data}
              draft={draft}
              onApply={isNew ? editor.setDraft : undefined}
              onPreferencesChange={onPreferencesChange}
            />
          )}
          {advanced && (
            <>
              <div
                className="editor-tabs"
                role="tablist"
                aria-label={`Secciones de ${terms.activity}`}
              >
                {(
                  [
                    { id: "general", label: "General" },
                    {
                      id: "copies",
                      label: capitalizeTerm(terms.variants) + " (" + draft.copies.length + ")",
                    },
                    {
                      id: "playthroughs",
                      label:
                        capitalizeTerm(terms.journeys) + " (" + draft.playthroughs.length + ")",
                    },
                  ] as const
                ).map((item, index, items) => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    id={tabsId + "-" + item.id}
                    aria-controls={tabsId + "-panel"}
                    aria-selected={tab === item.id}
                    tabIndex={tab === item.id ? 0 : -1}
                    className={tab === item.id ? "active" : ""}
                    disabled={relationEditing && tab !== item.id}
                    onClick={() => setTab(item.id)}
                    onKeyDown={event => {
                      if (relationEditing) return;
                      const positions: Record<string, number> = {
                        ArrowRight: (index + 1) % items.length,
                        ArrowLeft: (index + items.length - 1) % items.length,
                        Home: 0,
                        End: items.length - 1,
                      };
                      const next = items[positions[event.key]];
                      if (!next) return;
                      event.preventDefault();
                      setTab(next.id);
                      document.getElementById(tabsId + "-" + next.id)?.focus();
                    }}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <div role="tabpanel" id={tabsId + "-panel"} aria-labelledby={tabsId + "-" + tab}>
                {tab === "general" && <GameGeneralPanel data={data} editor={editor} />}
                {tab === "copies" && <GameCopiesPanel data={data} editor={editor} />}
                {tab === "playthroughs" && <GamePlaythroughsPanel data={data} editor={editor} />}
              </div>
              {!missionIntent && (
                <ModalActions className="editor-save-bar">
                  {relationEditing && (
                    <output>Guarda o descarta primero la edición de la relación.</output>
                  )}
                  {isNew && (
                    <Button disabled={relationEditing} onClick={() => setAdvanced(false)}>
                      Creación rápida
                    </Button>
                  )}
                  <Button
                    onClick={() => {
                      if (confirmClose()) onClose();
                    }}
                  >
                    Cancelar
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    disabled={relationEditing || !draft.title.trim()}
                  >
                    {isNew ? `Crear ${terms.activity}` : "Guardar cambios generales"}
                  </Button>
                </ModalActions>
              )}
            </>
          )}
        </form>
      </Modal>
      {showQuickOptions && (
        <QuickCopyModal
          data={data}
          presets={quickPresets}
          existingKeys={existingQuickKeys}
          onUse={addCopyFromPreset}
          onClose={() => setShowQuickOptions(false)}
        />
      )}
    </GamesScope>
  );
}
