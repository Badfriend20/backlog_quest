import type { InputHTMLAttributes, ReactNode } from "react";
import styled from "styled-components";
const Label = styled.label`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 48px;
  cursor: pointer;
  color: var(--text);
  input {
    appearance: none;
    flex: 0 0 44px;
    width: 44px;
    height: 26px;
    padding: 0;
    margin: 0;
    border-radius: 999px;
    background: var(--panel-3);
    border: 1px solid var(--border);
    position: relative;
    transition: background var(--duration-fast) ease;
    cursor: pointer;
  }
  input::before {
    content: "";
    position: absolute;
    left: 3px;
    top: 3px;
    width: 18px;
    height: 18px;
    border-radius: 50%;
    background: var(--muted);
    transition: transform var(--duration-fast) ease;
  }
  input:checked {
    background: var(--purple);
    border-color: var(--purple);
  }
  input:checked::before {
    transform: translateX(18px);
    background: var(--primary-text);
  }
  input:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;
export function Switch({
  children,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "role"> & { children: ReactNode }) {
  return (
    <Label>
      <span>{children}</span>
      <input {...props} type="checkbox" role="switch" />
    </Label>
  );
}
