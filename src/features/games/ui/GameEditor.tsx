import { useState } from "react";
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
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === "general"}
                  className={tab === "general" ? "active" : ""}
                  disabled={relationEditing && tab !== "general"}
                  onClick={() => setTab("general")}
                >
                  General
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === "copies"}
                  className={tab === "copies" ? "active" : ""}
                  disabled={relationEditing && tab !== "copies"}
                  onClick={() => setTab("copies")}
                >
                  {capitalizeTerm(terms.variants)} ({draft.copies.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === "playthroughs"}
                  className={tab === "playthroughs" ? "active" : ""}
                  disabled={relationEditing && tab !== "playthroughs"}
                  onClick={() => setTab("playthroughs")}
                >
                  {capitalizeTerm(terms.journeys)} ({draft.playthroughs.length})
                </button>
              </div>
              {tab === "general" && <GameGeneralPanel data={data} editor={editor} />}
              {tab === "copies" && <GameCopiesPanel data={data} editor={editor} />}
              {tab === "playthroughs" && <GamePlaythroughsPanel data={data} editor={editor} />}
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
