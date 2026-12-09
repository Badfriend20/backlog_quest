import { useCallback, useEffect, useRef, useState } from "react";

export interface DismissiblePopoverController<TRoot extends HTMLElement = HTMLDivElement> {
  open: boolean;
  rootRef: React.RefObject<TRoot | null>;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
  toggle(): void;
  close(options?: { restoreFocus?: boolean }): void;
}

function menuIndex(key: string, index: number, length: number) {
  if (key === "End") return length - 1;
  if (key === "ArrowUp") return index <= 0 ? length - 1 : index - 1;
  return (index + 1) % length;
}

export function useDismissiblePopover<
  TRoot extends HTMLElement = HTMLDivElement,
>(): DismissiblePopoverController<TRoot> {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<TRoot>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const toggle = useCallback(() => setOpen(current => !current), []);
  const close = useCallback(({ restoreFocus = false } = {}) => {
    setOpen(false);
    if (restoreFocus) triggerRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;

    function closeFromOutside(event: PointerEvent) {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) close();
    }

    function closeFromKeyboard(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        close({ restoreFocus: true });
        return;
      }
      if (!rootRef.current?.contains(document.activeElement)) return;
      const items = [
        ...rootRef.current.querySelectorAll<HTMLElement>(
          '[role="menuitem"],[role="menuitemradio"]'
        ),
      ].filter(item => !item.hasAttribute("disabled"));
      if (!items.length || !["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      const index = items.indexOf(document.activeElement as HTMLElement);
      const next = event.key === "Home" ? 0 : menuIndex(event.key, index, items.length);
      items[next]?.focus();
    }

    document.addEventListener("pointerdown", closeFromOutside);
    document.addEventListener("keydown", closeFromKeyboard);
    return () => {
      document.removeEventListener("pointerdown", closeFromOutside);
      document.removeEventListener("keydown", closeFromKeyboard);
    };
  }, [close, open]);

  return {
    open,
    rootRef,
    triggerRef,
    toggle,
    close,
  };
}
