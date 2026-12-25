import { useState, useId } from "react";
import { ActivityTemplateTools } from "./ActivityTemplateTools";
import type { GameEditorProps } from "./gameEditorTypes";
import { Button, Modal, ModalActions } from "../../../shared/ui";
import { QuickCopyModal } from "./QuickCopyModal";
import { GameGeneralPanel } from "./GameGeneralPanel";
import { GameCopiesPanel } from "./GameCopiesPanel";
import { GameContentsSection } from "./GameContentsSection";
import { GamePlaythroughsPanel } from "./GamePlaythroughsPanel";
import { useGameEditor } from "./useGameEditor";
import { GamesScope } from "./GamesStyles";
import { capitalizeTerm, useVocabulary } from "../../../shared/vocabulary";
import type { GameEditorTab } from "./gameEditorControllerTypes";

export function GameEditor(props: GameEditorProps) {
  const { game, missionIntent, onClose, onPreferencesChange } = props;
  const terms = useVocabulary();
  const tabsId = useId();
  const [advanced, setAdvanced] = useState(Boolean(game));
  const editor = useGameEditor(props);
  const {
    isNew,
    draft,
    tab,
    setTab,
    submit,
    dirty,
    directAdd,
    relationEditing,
    editorData: data,
  } = editor;
  const confirmClose = () =>
    !dirty ||
    window.confirm(
      "¿Salir sin guardar los cambios pendientes? Se descartarán también las relaciones y opciones nuevas."
    );
  const tabs: { id: GameEditorTab; label: string }[] = [
    { id: "general", label: "General" },
    { id: "copies", label: capitalizeTerm(terms.variants) + " (" + draft.copies.length + ")" },
    { id: "contents", label: capitalizeTerm(terms.contents) + " (" + draft.contents.length + ")" },
  ];
  if (!isNew)
    tabs.push({
      id: "playthroughs",
      label: capitalizeTerm(terms.journeys) + " (" + draft.playthroughs.length + ")",
    });
  const focused = directAdd || Boolean(missionIntent);
  const title = getEditorTitle();
  function getEditorTitle() {
    if (directAdd)
      return `Agregar ${tab === "contents" ? terms.content : terms.variant} · ${game?.title}`;
    return isNew ? `Agregar ${terms.activity}` : draft.title;
  }

  function selectTab(next: GameEditorTab) {
    if (!relationEditing) setTab(next);
  }
  return (
    <GamesScope>
      <Modal
        title={title}
        eyebrow={isNew ? "NUEVO REGISTRO" : "BIBLIOTECA"}
        onClose={onClose}
        canClose={confirmClose}
        dirty={dirty}
      >
        <form onSubmit={submit}>
          {!focused && (
            <div
              className="editor-tabs"
              role="tablist"
              aria-label={`Secciones de ${terms.activity}`}
            >
              {tabs.map((item, index) => (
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
                  onClick={() => selectTab(item.id)}
                  onKeyDown={event => {
                    if (relationEditing) return;
                    const positions: Record<string, number> = {
                      ArrowRight: (index + 1) % tabs.length,
                      ArrowLeft: (index + tabs.length - 1) % tabs.length,
                      Home: 0,
                      End: tabs.length - 1,
                    };
                    const next = tabs[positions[event.key]];
                    if (!next) return;
                    event.preventDefault();
                    selectTab(next.id);
                    document.getElementById(tabsId + "-" + next.id)?.focus();
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}
          <div
            {...(!focused
              ? { role: "tabpanel", id: tabsId + "-panel", "aria-labelledby": tabsId + "-" + tab }
              : {})}
          >
            {tab === "general" && !advanced && (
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
                  Notas (opcional)
                  <textarea
                    value={draft.notes}
                    onChange={e => editor.patch("notes", e.target.value)}
                  />
                </label>
                <p>Con el nombre basta. Puedes agregar relaciones ahora o después de guardar.</p>
                <div className="creation-shortcuts">
                  <Button onClick={editor.addBlankCopy}>+ Agregar {terms.variant}</Button>
                  <Button onClick={editor.addContent}>+ Agregar {terms.content}</Button>
                  <Button onClick={() => setAdvanced(true)}>Más datos</Button>
                </div>
              </div>
            )}
            {tab === "general" && advanced && (
              <>
                {isNew && <Button onClick={() => setAdvanced(false)}>Creación rápida</Button>}
                <GameGeneralPanel data={data} editor={editor} />
              </>
            )}
            {tab === "general" && advanced && onPreferencesChange && !relationEditing && (
              <ActivityTemplateTools
                data={data}
                draft={draft}
                onApply={isNew ? editor.setDraft : undefined}
                onPreferencesChange={onPreferencesChange}
                allowSave={!isNew && !dirty}
              />
            )}
            {tab === "copies" && (
              <GameCopiesPanel
                data={data}
                editor={editor}
                onDirectCancel={focused ? onClose : undefined}
              />
            )}
            {tab === "contents" && (
              <GameContentsSection editor={editor} onDirectCancel={focused ? onClose : undefined} />
            )}
            {tab === "playthroughs" && <GamePlaythroughsPanel data={data} editor={editor} />}
          </div>
          {editor.error && (
            <p className="storage-alert" role="alert">
              {editor.error}
            </p>
          )}
          {!focused && (
            <ModalActions className="editor-save-bar">
              {!draft.title.trim() && !relationEditing && (
                <p>Escribe un nombre en General para guardar.</p>
              )}
              <output>
                {relationEditing
                  ? "Confirma o descarta la relación para continuar."
                  : "Los cambios de este registro se guardan juntos."}
              </output>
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
                {isNew ? "Crear" : "Guardar cambios"}
              </Button>
            </ModalActions>
          )}
          {focused && !relationEditing && (
            <ModalActions>
              <Button onClick={onClose}>Volver</Button>
            </ModalActions>
          )}
        </form>
      </Modal>
      {editor.showQuickOptions && (
        <QuickCopyModal
          data={data}
          presets={editor.quickPresets}
          existingKeys={editor.existingQuickKeys}
          onUse={editor.addCopyFromPreset}
          onClose={() => editor.setShowQuickOptions(false)}
        />
      )}
    </GamesScope>
  );
}
