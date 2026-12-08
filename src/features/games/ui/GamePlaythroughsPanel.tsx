import type { QuestData } from "../../../shared/kernel/quest";
import { Button, EmptyState, Eyebrow, Stack } from "../../../shared/ui";
import { GamePlaythroughCard } from "./GamePlaythroughCard";
import type { GameEditorController } from "./useGameEditor";
import { useVocabulary } from "../../../shared/vocabulary";

export function GamePlaythroughsPanel({
  data,
  editor,
}: {
  data: QuestData;
  editor: GameEditorController;
}) {
  const terms = useVocabulary();
  const { draft, addPlaythrough } = editor;
  const canCreate = Boolean(draft.copies.length && draft.contents.length);

  return (
    <Stack as="section" className="editor-panel">
      <div className="relation-toolbar">
        <div>
          <Eyebrow>HISTORIAL EDITABLE</Eyebrow>
          <h3>
            {terms.journeys} y {terms.repetitions}
          </h3>
          <p>
            Consulta cada {terms.journey} y abre su edición cuando sea necesario.
          </p>
        </div>
        <Button
          variant="primary"
          disabled={!canCreate || Boolean(editor.editingPlaythroughId)}
          title={
            canCreate
              ? undefined
              : `Registra ${terms.variant} y ${terms.content} antes de crear ${terms.journey}.`
          }
          onClick={addPlaythrough}
        >
          + Agregar {terms.journey}
        </Button>
      </div>
      {!draft.copies.length && (
        <EmptyState>
          Para crear {terms.journey}, primero registra {terms.variant}.
        </EmptyState>
      )}
      {!draft.contents.length && (
        <EmptyState>
          Para crear {terms.journey}, primero registra {terms.content}.
        </EmptyState>
      )}
      {!draft.playthroughs.length && (
        <EmptyState>Todavía no hay {terms.journeys}.</EmptyState>
      )}
      <div className="relation-card-list">
        {draft.playthroughs.map(play => (
          <GamePlaythroughCard key={play.id} data={data} play={play} editor={editor} />
        ))}
      </div>
    </Stack>
  );
}
