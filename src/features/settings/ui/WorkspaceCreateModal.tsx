import { useState } from "react";
import type { QuestData, VocabularyProfileId } from "../../../shared/kernel/quest";
import type { BacklogStorage } from "../../backlog";
import {
  emptyCatalogSelection,
  type WorkspaceCreation,
  type WorkspaceSource,
} from "../../../shared/kernel/workspaces";
import { Button, CheckRow, FormGrid, Modal, ModalActions } from "../../../shared/ui";
import { capitalizeTerm, resolveVocabulary, VOCABULARY_PROFILES } from "../../../shared/vocabulary";
import { VocabularyEditorModal } from "./VocabularyEditorModal";
import { WorkspaceCatalogOptions } from "./WorkspaceCatalogOptions";

export function WorkspaceCreateModal({
  data,
  storage,
  initialSource,
  onClose,
}: {
  data: QuestData;
  storage: BacklogStorage;
  initialSource: WorkspaceSource;
  onClose(): void;
}) {
  const [source, setSource] = useState(initialSource);
  const [draft, setDraft] = useState<WorkspaceCreation>({
    name: "",
    sourceId: source.id,
    profile: "generic",
    customVocabulary: {},
    catalogs: emptyCatalogSelection(),
    suggestedCatalogs: false,
    appearance: false,
    planning: false,
  });
  const [custom, setCustom] = useState(false);
  const [error, setError] = useState("");
  const dirty = Boolean(
    draft.name ||
    draft.profile !== "generic" ||
    draft.suggestedCatalogs ||
    draft.appearance ||
    draft.planning ||
    Object.values(draft.catalogs).some(items => items.length)
  );
  const terms = resolveVocabulary({
    vocabularyProfile: draft.profile,
    customVocabulary: draft.customVocabulary,
  });
  function patch(value: Partial<WorkspaceCreation>) {
    setDraft(current => ({ ...current, ...value }));
  }
  function selectSource(id: string) {
    try {
      const inspected = storage.workspaceSource?.(id, data);
      if (!inspected) return;
      setSource(inspected);
      patch({
        sourceId: id,
        catalogs: emptyCatalogSelection(),
        appearance: false,
        planning: false,
      });
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo leer el origen.");
    }
  }
  function submit() {
    try {
      storage.createWorkspace?.(draft, data);
      onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo crear el espacio.");
    }
  }
  return (
    <>
      <Modal
        title="Nuevo espacio"
        eyebrow="ESPACIOS"
        onClose={onClose}
        dirty={dirty}
        canClose={() => !dirty || window.confirm("¿Descartar este espacio sin crearlo?")}
      >
        <FormGrid>
          <label className="wide-field">
            <span>Nombre del espacio</span>
            <input
              maxLength={60}
              value={draft.name}
              onChange={event => patch({ name: event.target.value })}
              placeholder="Mi colección"
            />
          </label>
          <label className="wide-field">
            <span>¿Qué quieres organizar?</span>
            <select
              value={draft.profile}
              onChange={event => patch({ profile: event.target.value as VocabularyProfileId })}
            >
              {VOCABULARY_PROFILES.map(profile => (
                <option key={profile.id} value={profile.id}>
                  {profile.label}
                </option>
              ))}
              <option value="custom">Personalizado</option>
            </select>
          </label>
          {draft.profile === "custom" && (
            <Button className="wide-field" onClick={() => setCustom(true)}>
              Editar términos
            </Button>
          )}
          <p className="wide-field">
            {capitalizeTerm(terms.collection)} · Agregar {terms.activity} ·{" "}
            {capitalizeTerm(terms.variants)} · {capitalizeTerm(terms.contents)} ·{" "}
            {capitalizeTerm(terms.journeys)}
          </p>
          <CheckRow className="wide-field">
            <input
              type="checkbox"
              checked={draft.suggestedCatalogs}
              onChange={event => patch({ suggestedCatalogs: event.target.checked })}
            />
            <span>Incluir sugerencias editables de formas de acceso y tipos de recurso</span>
          </CheckRow>
        </FormGrid>
        <details>
          <summary>Reutilizar configuración de otro espacio (opcional)</summary>
          <FormGrid>
            <label className="wide-field">
              <span>Origen</span>
              <select value={source.id} onChange={event => selectSource(event.target.value)}>
                {storage.workspaces?.().map(item => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                    {item.archived ? " (archivado)" : ""}
                  </option>
                ))}
              </select>
            </label>
            <div className="wide-field">
              <WorkspaceCatalogOptions
                source={source}
                selection={draft.catalogs}
                onChange={catalogs => patch({ catalogs })}
              />
            </div>
            <CheckRow className="wide-field">
              <input
                type="checkbox"
                checked={draft.appearance}
                onChange={event => patch({ appearance: event.target.checked })}
              />
              <span>Conservar apariencia (tema, escala y densidad)</span>
            </CheckRow>
            <CheckRow className="wide-field">
              <input
                type="checkbox"
                checked={draft.planning}
                onChange={event => patch({ planning: event.target.checked })}
              />
              <span>Conservar preferencias de planificación y franjas</span>
            </CheckRow>
          </FormGrid>
        </details>
        <p>
          Se abrirá con 0 {terms.activities}, sin {terms.journeys}, agenda ni historial. Solo se
          copiarán las opciones elegidas.
        </p>
        {error && <p role="alert">{error}</p>}
        <ModalActions>
          <Button
            onClick={() => {
              if (!dirty || window.confirm("¿Descartar este espacio sin crearlo?")) onClose();
            }}
          >
            Cancelar
          </Button>
          <Button variant="primary" disabled={!draft.name.trim()} onClick={submit}>
            Crear y abrir espacio
          </Button>
        </ModalActions>
      </Modal>
      {custom && (
        <VocabularyEditorModal
          value={draft.customVocabulary}
          onChange={customVocabulary => patch({ customVocabulary })}
          onClose={() => setCustom(false)}
        />
      )}
    </>
  );
}
