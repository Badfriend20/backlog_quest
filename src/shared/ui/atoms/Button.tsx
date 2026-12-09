import type { ButtonHTMLAttributes } from "react";
import styled, { css } from "styled-components";

type ButtonVariant = "primary" | "ghost" | "danger" | "warning" | "text";
type ButtonSize = "default" | "compact";

const StyledButton = styled.button<{
  $variant: ButtonVariant;
  $size: ButtonSize;
  $fullWidth: boolean;
}>`
  width: ${({ $fullWidth }) => ($fullWidth ? "100%" : "auto")};
  padding: ${({ $size }) => ($size === "compact" ? "7px 10px" : "10px 14px")};
  border: 0;
  border-radius: var(--radius-control, 11px);
  min-height: ${({ $size }) => ($size === "compact" ? "38px" : "44px")};
  transition:
    background 160ms ease,
    border-color 160ms ease,
    transform 100ms ease,
    box-shadow 160ms ease;
  &:active:not(:disabled) {
    transform: scale(0.98);
  }
  color: inherit;
  font: inherit;
  font-size: ${({ $size }) => ($size === "compact" ? "0.85rem" : "inherit")};
  font-weight: 650;
  overflow-wrap: anywhere;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  cursor: pointer;

  ${({ $variant }) => {
    if ($variant === "primary") {
      return css`
        background: var(--purple);
        color: var(--primary-text, #140b22);
        box-shadow: 0 3px 10px color-mix(in srgb, var(--purple) 22%, transparent);

        &:hover:not(:disabled) {
          filter: brightness(1.04);
          box-shadow: 0 5px 14px color-mix(in srgb, var(--purple) 30%, transparent);
        }
      `;
    }
    if ($variant === "danger") {
      return css`
        background: color-mix(in srgb, var(--red) 12%, var(--panel));
        color: var(--text);
        border: 1px solid var(--red);
      `;
    }
    if ($variant === "warning") {
      return css`
        background: color-mix(in srgb, var(--warning) 12%, var(--panel));
        color: var(--warning);
        border: 1px solid var(--warning);

        &:hover:not(:disabled) {
          border-color: var(--cyan);
          color: var(--cyan);
        }
      `;
    }
    if ($variant === "text") {
      return css`
        padding: 6px;
        background: transparent;
        color: var(--cyan);
      `;
    }
    return css`
      background: var(--panel-2);
      border: 1px solid var(--border);

      &:hover:not(:disabled) {
        border-color: var(--cyan);
      }
    `;
  }}

  &:disabled {
    cursor: not-allowed;
    opacity: 0.45;
  }
`;

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

export function Button({
  variant = "ghost",
  size = "default",
  fullWidth = false,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <StyledButton
      {...props}
      type={type}
      $variant={variant}
      $size={size}
      $fullWidth={fullWidth}
      data-variant={variant}
    />
  );
}
