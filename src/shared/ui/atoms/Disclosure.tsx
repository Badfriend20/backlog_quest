import type { ReactNode } from "react";
import styled, { keyframes } from "styled-components";
import { Icon, type IconName } from "./Icon";

const reveal = keyframes`
  from { opacity: 0; }
  to { opacity: 1; }
`;

const Root = styled.details<{ $compact: boolean }>`
  min-width: 0;
  border: 1px solid var(--border);
  border-radius: var(--radius-control);
  background: color-mix(in srgb, var(--panel-2) 45%, var(--panel));
  transition: border-color var(--duration-fast) ease;
  > summary {
    display: flex;
    align-items: center;
    gap: 8px;
    list-style: none;
    min-height: 44px;
    padding: 9px 11px;
    cursor: pointer;
    color: var(--text);
    border-radius: var(--radius-control);
    font-size: ${({ $compact }) => ($compact ? "0.8rem" : "0.9rem")};
    transition: background var(--duration-fast) ease;
  }
  > summary::-webkit-details-marker {
    display: none;
  }
  > summary:hover {
    background: var(--panel-2);
  }
  > summary:focus-visible {
    outline: 2px solid var(--cyan);
    outline-offset: 2px;
  }
  &[open] {
    border-color: var(--purple);
  }
  &[open] > summary {
    border-bottom: 1px solid var(--border);
    border-end-start-radius: 0;
    border-end-end-radius: 0;
  }
  &[open] > summary > .disclosure-chevron {
    transform: rotate(180deg);
  }
  > summary > .disclosure-chevron {
    display: grid;
    place-items: center;
    margin-inline-start: auto;
    flex: 0 0 28px;
    height: 28px;
    border-radius: 8px;
    background: var(--panel-3);
    color: var(--text);
    transition: transform var(--duration-normal) ease;
  }
  > summary > .disclosure-label {
    display: grid;
    min-width: 0;
    gap: 3px;
    overflow-wrap: anywhere;
  }
  > summary > .disclosure-label > span:first-child {
    font-weight: 650;
  }
  > summary > .disclosure-label > small {
    font-size: 0.73rem;
    color: var(--muted);
  }
  > summary > .disclosure-value {
    margin-inline-start: auto;
    color: var(--cyan);
    font-variant-numeric: tabular-nums;
    font-weight: 750;
  }
  > summary > .disclosure-value + .disclosure-chevron {
    margin-inline-start: 0;
  }
  &[open] > .disclosure-body {
    animation: ${reveal} var(--duration-normal) ease-out;
  }
  > .disclosure-body {
    padding: 10px 12px;
    min-width: 0;
  }
`;

export function Disclosure({
  label,
  description,
  value,
  icon,
  compact = false,
  children,
}: {
  label: string;
  description?: string;
  value?: string | number;
  icon?: IconName;
  compact?: boolean;
  children: ReactNode;
}) {
  return (
    <Root $compact={compact} className="quest-disclosure">
      <summary>
        {icon && <Icon name={icon} size={18} />}
        <span className="disclosure-label">
          <span>{label}</span>
          {description && <small>{description}</small>}
        </span>
        {value !== undefined && <span className="disclosure-value">{value}</span>}
        <span className="disclosure-chevron">
          <Icon name="down" size={18} />
        </span>
      </summary>
      <div className="disclosure-body">{children}</div>
    </Root>
  );
}
