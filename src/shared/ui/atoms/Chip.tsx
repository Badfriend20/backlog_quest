import type { HTMLAttributes } from "react";
import styled, { css } from "styled-components";

export type ChipTone =
  | "status-green"
  | "status-cyan"
  | "status-orange"
  | "status-red"
  | "status-pink"
  | "status-yellow"
  | "status-purple";

export const chipBaseStyles = css`
  display: inline-flex;
  align-items: center;
  width: fit-content;
  min-height: 24px;
  padding: 4px 5px;
  border: 1px solid color-mix(in srgb, currentColor 48%, transparent);
  border-radius: 999px;
  max-width: 100%;
  overflow-wrap: anywhere;
  transition:
    color var(--duration-fast) ease,
    background var(--duration-fast) ease,
    border-color var(--duration-fast) ease;
  font:
    700 0.68rem/1.2 ui-monospace,
    SFMono-Regular,
    Menlo,
    monospace;
`;

export const chipToneStyles = css<{ $tone?: ChipTone | string }>`
  color: ${({ $tone }) => {
    if ($tone === "status-green") return "var(--green)";
    if ($tone === "status-cyan") return "var(--cyan)";
    if ($tone === "status-orange") return "var(--orange)";
    if ($tone === "status-red") return "var(--red)";
    if ($tone === "status-pink") return "var(--pink)";
    if ($tone === "status-yellow") return "var(--yellow)";
    return "var(--purple)";
  }};
  background: ${({ $tone }) => {
    if ($tone === "status-green") return "color-mix(in srgb, var(--green) 9%, var(--panel))";
    if ($tone === "status-cyan") return "color-mix(in srgb, var(--cyan) 9%, var(--panel))";
    if ($tone === "status-orange") return "color-mix(in srgb, var(--orange) 9%, var(--panel))";
    if ($tone === "status-red") return "color-mix(in srgb, var(--red) 9%, var(--panel))";
    if ($tone === "status-pink") return "color-mix(in srgb, var(--pink) 9%, var(--panel))";
    if ($tone === "status-yellow") return "color-mix(in srgb, var(--yellow) 9%, var(--panel))";
    return "color-mix(in srgb, var(--purple) 9%, var(--panel))";
  }};
`;

const StyledStatusChip = styled.span<{ $tone?: ChipTone | string }>`
  ${chipBaseStyles}
  ${chipToneStyles}
`;

export function StatusChip({
  tone,
  ...props
}: HTMLAttributes<HTMLSpanElement> & { tone?: ChipTone | string }) {
  return <StyledStatusChip {...props} $tone={tone} />;
}

export const PriorityChip = styled.span`
  ${chipBaseStyles}
  color: var(--yellow);
  background: color-mix(in srgb, var(--yellow) 9%, var(--panel));
`;
