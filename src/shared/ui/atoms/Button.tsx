import type { ButtonHTMLAttributes, Ref } from "react";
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
  @media (pointer: coarse) {
    min-height: 44px;
  }
  transition:
    background var(--duration-fast) ease,
    color var(--duration-fast) ease,
    border-color var(--duration-fast) ease,
    transform 100ms ease,
    box-shadow var(--duration-fast) ease;
  &:active:not(:disabled) {
    transform: scale(0.97);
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
        box-shadow: none;

        &:hover:not(:disabled) {
          filter: brightness(1.04);
          box-shadow: 0 2px 6px color-mix(in srgb, var(--purple) 15%, transparent);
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
      background: color-mix(in srgb, var(--panel-2) 65%, var(--panel));
      border: 1px solid var(--border);

      &:hover:not(:disabled) {
        border-color: var(--cyan);
        background: var(--panel-2);
      }
    `;
  }}

  &:disabled {
    cursor: not-allowed;
    opacity: 0.45;
  }
`;

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  ref?: Ref<HTMLButtonElement>;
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
