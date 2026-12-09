import { useEffect, type RefObject } from "react";
const focusable =
  'button:not(:disabled), input:not(:disabled):not([type="hidden"]), select:not(:disabled), textarea:not(:disabled), a[href], summary, [tabindex="0"]';
function topDialog() {
  return Array.from(document.querySelectorAll("dialog[open]")).at(-1);
}
function isolate(dialog: HTMLDialogElement) {
  const changed: HTMLElement[] = [];
  let node: HTMLElement | null = dialog;
  while (node?.parentElement) {
    for (const sibling of node.parentElement.children) {
      if (
        sibling === node ||
        !(sibling instanceof HTMLElement) ||
        sibling.inert ||
        sibling.matches("script,style,link,[data-modal-dismiss]")
      )
        continue;
      sibling.inert = true;
      changed.push(sibling);
    }
    node = node.parentElement;
    if (node === document.body) break;
  }
  return () => {
    for (const element of changed) element.inert = false;
  };
}
export function useModalFocus(ref: RefObject<HTMLDialogElement | null>) {
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const restore = isolate(dialog);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    (dialog.querySelector<HTMLElement>("[data-initial-focus]") ?? dialog).focus();
    function trap(event: KeyboardEvent) {
      if (event.key !== "Tab" || topDialog() !== dialog) return;
      const nodes = [...dialog!.querySelectorAll<HTMLElement>(focusable)].filter(
        node => node.tabIndex >= 0 && node.getClientRects().length > 0 && !node.closest("[inert]")
      );
      const first = nodes[0],
        last = nodes.at(-1);
      if (!first || !last) {
        event.preventDefault();
        return;
      }
      if (
        event.shiftKey &&
        (document.activeElement === first || !nodes.includes(document.activeElement as HTMLElement))
      ) {
        event.preventDefault();
        last.focus();
      } else if (
        !event.shiftKey &&
        (document.activeElement === last || !nodes.includes(document.activeElement as HTMLElement))
      ) {
        event.preventDefault();
        first.focus();
      }
    }
    function contain(event: FocusEvent) {
      if (topDialog() === dialog && event.target instanceof Node && !dialog!.contains(event.target))
        dialog!.focus();
    }
    document.addEventListener("keydown", trap);
    document.addEventListener("focusin", contain);
    return () => {
      document.removeEventListener("keydown", trap);
      document.removeEventListener("focusin", contain);
      restore();
      document.body.style.overflow = overflow;
      if (previous?.isConnected) previous.focus();
    };
  }, [ref]);
}
