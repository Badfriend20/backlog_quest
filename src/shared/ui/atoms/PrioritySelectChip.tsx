import { useId } from "react";
import styled, { keyframes } from "styled-components";
import { useDismissiblePopover } from "../hooks";
import { PriorityChip } from "./Chip";
import { Icon } from "./Icon";

export interface PrioritySelectOption {
  id: string;
  label: string;
  description?: string;
}

const reveal = keyframes`
  from { opacity: 0; translate: 0 4px; }
  to { opacity: 1; translate: 0 0; }
`;

const PriorityMenuRoot = styled.div`
  position: relative;
  width: fit-content;
  max-width: 100%;
`;

const PriorityFace = styled(PriorityChip)`
  gap: 3px;
  /* Reserve the canonical five-character value plus padding, border and chevron. */
  min-inline-size: calc(5ch + 27px);
  justify-content: center;
  svg {
    transition: transform var(--duration-fast) ease;
  }
`;

// Keep a comfortable touch target without drawing an oversized badge.
const PriorityTrigger = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  min-width: 44px;
  max-width: 100%;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: transparent;
  cursor: pointer;

  &[aria-expanded="true"] svg {
    transform: rotate(180deg);
  }

  &:hover ${PriorityFace}, &[aria-expanded="true"] ${PriorityFace} {
    background: var(--panel-2);
    border-color: var(--yellow);
  }

  &:focus-visible {
    outline: 2px solid var(--cyan);
    outline-offset: 2px;
  }
`;

const PriorityMenu = styled.div`
  animation: ${reveal} var(--duration-fast) ease-out;
  position: absolute;
  top: calc(100% + 7px);
  right: 0;
  z-index: 30;
  display: grid;
  width: min(180px, calc(100vw - 28px));
  padding: 6px;
  border: 1px solid var(--border);
  background: var(--panel);
  box-shadow: var(--shadow);
  border-radius: var(--radius-card);

  @media (max-width: 760px) {
    position: fixed;
    inset: auto 12px calc(76px + env(safe-area-inset-bottom)) 12px;
    width: auto;
    max-height: 60dvh;
    overflow: auto;
  }
  > span {
    padding: 7px 9px 5px;
    color: var(--muted);
    font-size: 0.7rem;
    font-weight: 800;
    text-transform: uppercase;
  }

  button {
    min-height: 44px;
    border-radius: 8px;
    padding: 8px 9px;
    border: 0;
    background: transparent;
    color: var(--text);
    text-align: left;
    cursor: pointer;
  }

  button:hover,
  button:focus-visible,
  button[aria-checked="true"] {
    background: var(--panel-2);
    color: var(--yellow);
  }
`;

export function PrioritySelectChip({
  value,
  options,
  onChange,
  label = "Prioridad",
}: {
  value: string;
  options: PrioritySelectOption[];
  onChange: (value: string) => void;
  label?: string;
}) {
  const { open, rootRef, triggerRef, toggle, close } = useDismissiblePopover();
  const menuId = `priority-menu-${useId().replaceAll(":", "")}`;
  const current = options.find(option => option.label === value);

  return (
    <PriorityMenuRoot ref={rootRef}>
      <PriorityTrigger
        ref={triggerRef}
        type="button"
        title={current?.description}
        aria-label={`Cambiar ${label.toLocaleLowerCase()}. Actual: ${value}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={toggle}
      >
        <PriorityFace data-priority-face="">
          {value} <Icon name="down" size={12} />
        </PriorityFace>
      </PriorityTrigger>
      {open && (
        <PriorityMenu id={menuId} role="menu">
          <span>{label}</span>
          {options.map(option => (
            <button
              key={option.id}
              type="button"
              role="menuitemradio"
              aria-checked={option.label === value}
              title={option.description}
              onClick={() => {
                close({ restoreFocus: true });
                onChange(option.label);
              }}
            >
              {option.label}
            </button>
          ))}
        </PriorityMenu>
      )}
    </PriorityMenuRoot>
  );
}
