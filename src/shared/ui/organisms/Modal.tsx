import type React from "react";
import { useEffect, useId, useRef } from "react";
import styled, { keyframes } from "styled-components";

const reveal = keyframes`
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
`;
import { Eyebrow } from "../layout";
import { Icon } from "../atoms/Icon";

const MODAL_HISTORY_KEY = "backlogQuestModal";

interface ModalHistoryEntry {
  id: string;
  marker: string;
  close(): void;
  canClose?: () => boolean;
  cleanupTimer?: number;
}

const modalHistoryStack: ModalHistoryEntry[] = [];
let modalHistoryListening = false;

function currentModalMarker() {
  const state = window.history.state as Record<string, unknown> | null;
  return state?.[MODAL_HISTORY_KEY];
}

function stopModalHistoryListeners() {
  if (!modalHistoryListening || modalHistoryStack.length) return;
  window.removeEventListener("popstate", closeTopModalFromHistory);
  window.removeEventListener("keydown", closeTopModalWithEscape);
  modalHistoryListening = false;
}

function closeTopModalFromHistory() {
  const entry = modalHistoryStack.at(-1);
  if (!entry || currentModalMarker() === entry.marker) return;
  if (entry.canClose && !entry.canClose()) {
    window.history.pushState({ ...window.history.state, [MODAL_HISTORY_KEY]: entry.marker }, "");
    return;
  }
  modalHistoryStack.pop();
  entry.close();
  stopModalHistoryListeners();
}

function requestModalClose(id: string) {
  const entry = modalHistoryStack.find(item => item.id === id);
  if (!entry) return;
  if (currentModalMarker() === entry.marker) {
    window.history.back();
    return;
  }
  if (entry.canClose && !entry.canClose()) return;
  modalHistoryStack.splice(modalHistoryStack.indexOf(entry), 1);
  entry.close();
  stopModalHistoryListeners();
}

function closeTopModalWithEscape(event: KeyboardEvent) {
  if (event.key !== "Escape" || event.defaultPrevented) return;
  const entry = modalHistoryStack.at(-1);
  if (entry) requestModalClose(entry.id);
}

function registerModalHistory(id: string, close: () => void, canClose?: () => boolean) {
  const existing = modalHistoryStack.find(entry => entry.id === id);
  if (existing) {
    if (existing.cleanupTimer) window.clearTimeout(existing.cleanupTimer);
    existing.cleanupTimer = undefined;
    existing.close = close;
    existing.canClose = canClose;
    return;
  }

  const marker = `${id}-${Date.now()}`;
  const previousState = window.history.state;
  const safeState =
    previousState && typeof previousState === "object"
      ? (previousState as Record<string, unknown>)
      : {};
  window.history.pushState({ ...safeState, [MODAL_HISTORY_KEY]: marker }, "");
  modalHistoryStack.push({ id, marker, close, canClose });

  if (!modalHistoryListening) {
    window.addEventListener("popstate", closeTopModalFromHistory);
    window.addEventListener("keydown", closeTopModalWithEscape);
    modalHistoryListening = true;
  }
}

function unregisterModalHistory(id: string) {
  const entry = modalHistoryStack.find(item => item.id === id);
  if (!entry) return;
  entry.cleanupTimer = window.setTimeout(() => {
    const current = modalHistoryStack.find(item => item.id === id);
    if (!current) return;
    modalHistoryStack.splice(modalHistoryStack.indexOf(current), 1);
    if (currentModalMarker() === current.marker) window.history.back();
    stopModalHistoryListeners();
  }, 0);
}

const Backdrop = styled.div<{ $sheet: boolean }>`
  position: fixed;
  inset: 0;
  z-index: 50;
  display: grid;
  place-items: center;
  padding: 18px;
  background: rgba(4, 2, 8, 0.78);

  @media (max-width: 760px) {
    padding: 0;
    align-items: ${({ $sheet }) => ($sheet ? "end" : "center")};
  }
`;

const DismissLayer = styled.button`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: default;
`;

const Dialog = styled.dialog<{ $large: boolean; $sheet: boolean }>`
  position: relative;
  z-index: 1;
  width: ${({ $large }) => ($large ? "min(1400px, calc(100vw - 36px))" : "min(820px, 100%)")};
  max-height: ${({ $large }) => ($large ? "94vh" : "92vh")};
  margin: 0;
  padding: 22px;
  overflow-y: auto;
  border: 1px solid var(--border);
  border-radius: 20px;
  background: var(--panel);
  color: var(--text);
  box-shadow: var(--shadow);
  animation: ${reveal} 220ms ease-out;

  @media (max-width: 760px) {
    width: 100%;
    height: ${({ $sheet }) => ($sheet ? "auto" : "100dvh")};
    max-height: ${({ $sheet }) => ($sheet ? "85dvh" : "100dvh")};
    border: 0;
    border-radius: ${({ $sheet }) => ($sheet ? "24px 24px 0 0" : "0")};
    padding: 16px 16px calc(16px + env(safe-area-inset-bottom));
  }
`;

const Header = styled.div`
  position: sticky;
  top: -22px;
  z-index: 2;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
  margin: -22px -22px 22px;
  padding: 22px;
  border-bottom: 1px solid var(--border);
  background: inherit;

  @media (max-width: 760px) {
    top: -16px;
    margin: -16px -16px 18px;
    padding: 16px;
  }
`;

const CloseButton = styled.button`
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  flex: 0 0 auto;
  border: 0;
  border-radius: 8px;
  background: var(--panel-2);
  color: inherit;
  font: inherit;
  font-size: 1.6rem;
  cursor: pointer;
`;

export function Modal({
  title,
  eyebrow,
  onClose,
  canClose,
  children,
  size = "default",
}: Readonly<{
  title: string;
  eyebrow: string;
  onClose: () => void;
  canClose?: () => boolean;
  children: React.ReactNode;
  size?: "default" | "large" | "sheet";
}>) {
  const modalId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const dialog = dialogRef.current;
    if (!dialog) return;
    const firstInput = dialog.querySelector<HTMLElement>("[data-initial-focus]");
    (firstInput ?? dialog).focus();
    function trap(event: KeyboardEvent) {
      if (
        event.key !== "Tab" ||
        !dialog ||
        Array.from(document.querySelectorAll("dialog[open]")).at(-1) !== dialog
      )
        return;
      const nodes = [
        ...dialog.querySelectorAll<HTMLElement>(
          'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex="0"]'
        ),
      ].filter(node => node.getClientRects().length > 0);
      const first = nodes[0];
      const last = nodes.at(-1);
      if (!first || !last) {
        event.preventDefault();
        return;
      }
      if (
        event.shiftKey &&
        (document.activeElement === first || document.activeElement === dialog)
      ) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", trap);
    return () => {
      document.removeEventListener("keydown", trap);
      previous?.focus();
    };
  }, []);

  useEffect(() => {
    registerModalHistory(modalId, onClose, canClose);
    return () => unregisterModalHistory(modalId);
  }, [modalId, onClose, canClose]);

  return (
    <Backdrop $sheet={size === "sheet"}>
      <DismissLayer
        type="button"
        aria-label="Cerrar modal"
        onClick={() => requestModalClose(modalId)}
      />
      <Dialog
        ref={dialogRef}
        tabIndex={-1}
        open
        $large={size === "large"}
        $sheet={size === "sheet"}
        aria-modal="true"
        aria-label={title}
      >
        <Header>
          <div>
            <Eyebrow>{eyebrow}</Eyebrow>
            <h2>{title}</h2>
          </div>
          <CloseButton type="button" onClick={() => requestModalClose(modalId)} aria-label="Cerrar">
            <Icon name="close" size={24} />
          </CloseButton>
        </Header>
        {children}
      </Dialog>
    </Backdrop>
  );
}
