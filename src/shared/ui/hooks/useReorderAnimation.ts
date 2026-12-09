import { useLayoutEffect, useRef } from "react";

type Position = { x: number; y: number };
type Snapshot = { order: string[]; positions: Map<string, Position> };

/** Animate existing keyed items after a reorder without delaying the actual DOM or data update. */
export function useReorderAnimation<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const previous = useRef<Snapshot | null>(null);
  const animations = useRef(new Map<HTMLElement, Animation>());

  useLayoutEffect(() => {
    const container = ref.current;
    if (!container) {
      previous.current = null;
      return;
    }
    const items = Array.from(container.children).filter(
      (element): element is HTMLElement =>
        element instanceof HTMLElement && Boolean(element.dataset.reorderId)
    );
    const order = items.map(element => element.dataset.reorderId!);
    const last = previous.current;
    const reordered =
      last &&
      last.order.length === order.length &&
      order.every(id => last.positions.has(id)) &&
      order.some((id, index) => id !== last.order[index]);
    const reduced =
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      Boolean(container.closest(".reduce-motion"));
    const running = animations.current;
    if (reordered || reduced) {
      running.forEach(animation => animation.cancel());
      running.clear();
    }
    const bounds = container.getBoundingClientRect();
    const positions = new Map<string, Position>();
    for (const element of items) {
      const box = element.getBoundingClientRect();
      const id = element.dataset.reorderId!;
      // Keep the last resting coordinates when another render occurs during an animation.
      const position =
        running.has(element) && last?.positions.has(id)
          ? last.positions.get(id)!
          : { x: box.left - bounds.left, y: box.top - bounds.top };
      positions.set(id, position);
    }
    previous.current = { order, positions };
    if (!reordered || reduced) return;

    for (const element of items) {
      const id = element.dataset.reorderId!;
      const before = last.positions.get(id)!;
      const after = positions.get(id)!;
      const x = before.x - after.x;
      const y = before.y - after.y;
      if ((Math.abs(x) < 1 && Math.abs(y) < 1) || typeof element.animate !== "function") continue;
      const animation = element.animate(
        [{ transform: `translate(${x}px, ${y}px)` }, { transform: "translate(0, 0)" }],
        { duration: 220, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" }
      );
      running.set(element, animation);
      const clear = () => {
        if (running.get(element) === animation) running.delete(element);
      };
      animation.onfinish = clear;
      animation.oncancel = clear;
    }
  });

  useLayoutEffect(() => {
    const running = animations.current;
    return () => {
      running.forEach(animation => animation.cancel());
      running.clear();
    };
  }, []);

  return ref;
}
