import { useRef } from "react";
import { Button, Icon } from "../../../shared/ui";
export function QueueMoveButton({
  title,
  gameId,
  position,
  max,
  dragging,
  setDragging,
  onMove,
}: {
  title: string;
  gameId: string;
  position: number;
  max: number;
  dragging: string | null;
  setDragging(id: string | null): void;
  onMove(id: string, position: number): void;
}) {
  const touch = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  return (
    <Button
      size="compact"
      aria-label={`Mover ${title} a otra posición o soltar aquí`}
      data-queue-position={position}
      style={{ touchAction: "none", cursor: "grab" }}
      draggable
      onDragStart={event => {
        setDragging(gameId);
        event.dataTransfer.setData("text/plain", gameId);
      }}
      onDragEnd={() => setDragging(null)}
      onDragOver={event => {
        if (dragging) event.preventDefault();
      }}
      onDrop={event => {
        event.preventDefault();
        if (dragging) onMove(dragging, position);
        setDragging(null);
      }}
      onPointerDown={event => {
        suppressClick.current = false;
        if (event.pointerType !== "touch" && event.pointerType !== "pen") return;
        touch.current = { x: event.clientX, y: event.clientY, moved: false };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={event => {
        const origin = touch.current;
        if (!origin) return;
        if (Math.hypot(event.clientX - origin.x, event.clientY - origin.y) > 8) {
          origin.moved = true;
          setDragging(gameId);
        }
      }}
      onPointerUp={event => {
        const origin = touch.current;
        touch.current = null;
        if (!origin?.moved) return;
        suppressClick.current = true;
        window.setTimeout(() => {
          suppressClick.current = false;
        }, 300);
        const target = document
          .elementFromPoint(event.clientX, event.clientY)
          ?.closest<HTMLElement>("[data-queue-position]");
        const next = Number(target?.dataset.queuePosition);
        if (Number.isInteger(next) && next >= 1 && next <= max) onMove(gameId, next);
        setDragging(null);
      }}
      onPointerCancel={() => {
        touch.current = null;
        setDragging(null);
      }}
      onClick={() => {
        if (suppressClick.current) {
          suppressClick.current = false;
          return;
        }
        const raw = window.prompt("Nueva posición", String(position));
        const next = Number(raw);
        if (raw && Number.isInteger(next) && next >= 1 && next <= max) onMove(gameId, next);
      }}
    >
      <Icon name="queue" size={16} /> Mover
    </Button>
  );
}
