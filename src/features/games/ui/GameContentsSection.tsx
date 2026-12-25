import { Button, EmptyState, useReorderAnimation } from "../../../shared/ui";
import { GameContentCard } from "./GameContentCard";
import type { GameEditorController } from "./useGameEditor";
import { useVocabulary } from "../../../shared/vocabulary";

export function GameContentsSection({
  editor,
  onDirectCancel,
}: {
  editor: GameEditorController;
  onDirectCancel?: () => void;
}) {
  const terms = useVocabulary();
  const { draft, addContent } = editor;
  const contentList = useReorderAnimation<HTMLDivElement>();

  if (editor.directAdd) {
    const content = draft.contents.find(item => item.id === editor.editingContentId);
    return content ? (
      <GameContentCard
        content={content}
        index={0}
        total={1}
        editor={editor}
        onDirectCancel={onDirectCancel}
      />
    ) : null;
  }
  return (
    <section className="wide-field game-contents-section">
      <div className="relation-toolbar">
        <div>
          <h3>{terms.contents}</h3>
          <p>
            Registra partes reales de la actividad, como una campaña, complemento, capítulo o
            módulo.
          </p>
        </div>
        <Button variant="primary" disabled={Boolean(editor.editingContentId)} onClick={addContent}>
          + Agregar {terms.content}
        </Button>
      </div>
      {!draft.contents.length && (
        <EmptyState>No tienes que crear contenido si la actividad se realiza completa.</EmptyState>
      )}
      <div className="relation-card-list" ref={contentList}>
        {draft.contents.map(
          (content, index) =>
            (!editor.editingContentId || editor.editingContentId === content.id) && (
              <GameContentCard
                key={content.id}
                content={content}
                index={index}
                total={draft.contents.length}
                editor={editor}
              />
            )
        )}
      </div>
    </section>
  );
}
