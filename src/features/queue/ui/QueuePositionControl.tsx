import { useState } from "react";
import styled from "styled-components";
import type { QueueItem } from "../../../shared/kernel/quest";
import { Button, Icon, Modal, ModalActions } from "../../../shared/ui";

const PositionFace = styled.span<{ $pinned: boolean }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  min-width: 30px;
  min-height: 32px;
  padding-inline: 6px;
  color: ${({ $pinned }) => ($pinned ? "var(--yellow)" : "var(--text)")};
  background: color-mix(
    in srgb,
    ${({ $pinned }) => ($pinned ? "var(--yellow)" : "var(--purple)")} 13%,
    var(--panel)
  );
  border: 1px solid ${({ $pinned }) => ($pinned ? "var(--yellow)" : "var(--purple)")};
  border-radius: 9px;
  font:
    750 0.8rem/1.3 ui-monospace,
    SFMono-Regular,
    Menlo,
    monospace;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
`;

const PositionTrigger = styled(Button)`
  padding: 0;
  min-width: 44px;
  min-height: 44px;
  &:hover:not(:disabled) ${PositionFace} {
    border-color: var(--cyan);
  }
`;

export function QueuePositionControl({
  item,
  title,
  onSetPinned,
}: {
  item: QueueItem;
  title: string;
  onSetPinned?: (gameId: string, pinned: boolean) => string | undefined;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const label = item.pinned ? `FIJO · ${item.pinnedPosition ?? item.position}` : item.position;
  const action = item.pinned ? "Liberar posición" : "Fijar posición";
  if (!onSetPinned) return <PositionFace $pinned={item.pinned}>{label}</PositionFace>;
  return (
    <>
      <PositionTrigger
        variant="text"
        aria-label={`Administrar posición manual de ${title}. Actual: ${item.position}${item.pinned ? ", fija" : ""}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        title={action}
        onClick={() => {
          setError("");
          setOpen(true);
        }}
      >
        <PositionFace $pinned={item.pinned}>
          {label} <Icon name="down" size={12} />
        </PositionFace>
      </PositionTrigger>
      {open && (
        <Modal
          size="sheet"
          eyebrow="LISTA"
          title={`Posición manual · ${title}`}
          onClose={() => setOpen(false)}
        >
          <p>
            Posición actual: <strong>{item.position}</strong>.
          </p>
          <p>
            {item.pinned
              ? "Liberar permite volver a mover esta actividad. Por ahora conservará su posición actual."
              : "Fijar reserva esta posición del orden manual y evita movimientos. También favorece la actividad en la rotación sugerida cuando sea elegible."}
          </p>
          {error && <p role="alert">{error}</p>}
          <ModalActions>
            <Button onClick={() => setOpen(false)}>Cancelar</Button>
            <Button
              variant="primary"
              onClick={() => {
                const result = onSetPinned(item.gameId, !item.pinned);
                if (result) setError(result);
                else setOpen(false);
              }}
            >
              {action}
            </Button>
          </ModalActions>
        </Modal>
      )}
    </>
  );
}
