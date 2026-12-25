import type { QuestData } from "../../../shared/kernel/quest";
import { EmptyState, Eyebrow, Stack } from "../../../shared/ui";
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
  const { draft } = editor;

  return (
    <Stack as="section" className="editor-panel">
      <div className="relation-toolbar">
        <div>
          <Eyebrow>HISTORIAL</Eyebrow>
          <h3>
            {terms.journeys} y {terms.repetitions}
          </h3>
          <p>
            Para iniciar, continuar o registrar un {terms.journey}, usa Gestionar {terms.journeys}{" "}
            desde el detalle.
          </p>
        </div>
      </div>
      {!draft.playthroughs.length && <EmptyState>Todavía no hay {terms.journeys}.</EmptyState>}
      <div className="relation-card-list">
        {draft.playthroughs.map(play => (
          <GamePlaythroughCard key={play.id} data={data} play={play} editor={editor} />
        ))}
      </div>
    </Stack>
  );
}
