import { useId } from "react";
import styled, { keyframes } from "styled-components";
import { useDismissiblePopover } from "../hooks";
import { chipBaseStyles } from "./Chip";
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

const PriorityTrigger = styled.button`
  ${chipBaseStyles}
  min-height: 44px;
  gap: 5px;
  border-color: var(--yellow);
  background: rgba(255, 213, 106, 0.08);
  color: var(--yellow);
  cursor: pointer;
  transition:
    background var(--duration-fast) ease,
    border-color var(--duration-fast) ease;
  svg {
    transition: transform var(--duration-fast) ease;
  }
  &[aria-expanded="true"] svg {
    transform: rotate(180deg);
  }

  &:hover {
    background: var(--panel-2);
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
}: {
  value: string;
  options: PrioritySelectOption[];
  onChange: (value: string) => void;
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
        aria-label={`Cambiar prioridad. Actual: ${value}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={toggle}
      >
        {value} <Icon name="down" size={16} />
      </PriorityTrigger>
      {open && (
        <PriorityMenu id={menuId} role="menu">
          <span>Prioridad</span>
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
