import { Button, EmptyState, Eyebrow, useReorderAnimation } from "../../../shared/ui";
import { GameContentCard } from "./GameContentCard";
import type { GameEditorController } from "./useGameEditor";
import { useVocabulary } from "../../../shared/vocabulary";

export function GameContentsSection({ editor }: { editor: GameEditorController }) {
  const terms = useVocabulary();
  const { draft, addContent } = editor;
  const contentList = useReorderAnimation<HTMLDivElement>();

  return (
    <section className="wide-field game-contents-section">
      <div className="relation-toolbar">
        <div>
          <Eyebrow>CATÁLOGO · {terms.activity.toUpperCase()}</Eyebrow>
          <h3>{terms.contents}</h3>
          <p>
            Registra etapas, módulos, complementos u objetivos antes de usarlos en {terms.journeys}.
          </p>
        </div>
        <Button variant="primary" disabled={Boolean(editor.editingContentId)} onClick={addContent}>
          + Agregar {terms.content}
        </Button>
      </div>
      {!draft.contents.length && (
        <EmptyState>
          Registra {terms.content} antes de crear {terms.mission} o {terms.journey}.
        </EmptyState>
      )}
      <div className="relation-card-list" ref={contentList}>
        {draft.contents.map((content, index) => (
          <GameContentCard
            key={content.id}
            content={content}
            index={index}
            total={draft.contents.length}
            editor={editor}
          />
        ))}
      </div>
    </section>
  );
}
