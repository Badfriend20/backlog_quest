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
  const [advanced,setAdvanced]=useState(Boolean(game||missionIntent));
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
  const [initialDraft] = useState(()=>JSON.stringify(editor.draft));
  const dirty = game
    ? JSON.stringify(draft) !== JSON.stringify(game)
    : JSON.stringify(draft)!==initialDraft;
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
          {isNew&&!advanced&&<div className="editor-panel">
            <label>Nombre<input required value={draft.title} onChange={e=>editor.patch("title",e.target.value)} placeholder={`Nombre de ${terms.activity}`}/></label>
            <label>Notas<textarea value={draft.notes} onChange={e=>editor.patch("notes",e.target.value)}/></label>
            <Button onClick={()=>setAdvanced(true)}>Edición avanzada</Button>
            <ModalActions><Button onClick={()=>{if(confirmClose())onClose();}}>Cancelar</Button><Button type="submit" variant="primary">Crear</Button></ModalActions>
          </div>}
          {isNew&&onPreferencesChange&&<ActivityTemplateTools data={data} draft={draft} onApply={editor.setDraft} onPreferencesChange={onPreferencesChange}/>}
          {advanced&&<>
          <div className="editor-tabs" role="tablist" aria-label={`Secciones de ${terms.activity}`}>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "general"}
              className={tab === "general" ? "active" : ""}
              onClick={() => setTab("general")}
            >
              General
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "copies"}
              className={tab === "copies" ? "active" : ""}
              onClick={() => setTab("copies")}
            >
              {capitalizeTerm(terms.variants)} ({draft.copies.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "playthroughs"}
              className={tab === "playthroughs" ? "active" : ""}
              onClick={() => setTab("playthroughs")}
            >
              {capitalizeTerm(terms.journeys)} ({draft.playthroughs.length})
            </button>
          </div>
          {tab === "general" && <GameGeneralPanel data={data} editor={editor} />}
          {tab === "copies" && <GameCopiesPanel data={data} editor={editor} />}
          {tab === "playthroughs" && <GamePlaythroughsPanel data={data} editor={editor} />}
          {(tab === "general" || isNew) && (
            <ModalActions>
              {isNew&&<Button onClick={()=>setAdvanced(false)}>Creación rápida</Button>}
              <Button
                onClick={() => {
                  if (confirmClose()) onClose();
                }}
              >
                Cancelar
              </Button>
              <Button type="submit" variant="primary">
                {isNew?"Crear actividad":"Guardar cambios generales"}
              </Button>
            </ModalActions>
          )}
          </>}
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
