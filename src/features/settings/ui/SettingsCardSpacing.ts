import { css } from "styled-components";

export const settingsCardSpacing = css`
  display: grid;
  align-content: start;
  gap: 12px;
  min-width: 0;
  overflow-wrap: anywhere;

  > *,
  .settings-block > *,
  .settings-inset > * {
    min-width: 0;
  }

  > :is(h2, h3, p, dl),
  .settings-block > :is(h2, h3, h4, p),
  .settings-inset > :is(h3, h4, p) {
    margin: 0;
  }

  > p,
  .settings-block > p,
  .settings-inset > p {
    color: var(--muted);
    line-height: 1.5;
  }

  .settings-block,
  .settings-inset {
    display: grid;
    align-content: start;
    gap: 12px;
    min-width: 0;
  }

  .settings-block:not(.settings-card-header) {
    padding-top: 16px;
    border-top: 1px solid var(--border);
  }

  .settings-inset {
    padding: 12px;
    border: 1px solid var(--border);
    border-radius: var(--radius-card, 16px);
    background: var(--panel-2);
  }

  > label:not(:has(input[type="checkbox"])),
  .settings-block > label:not(:has(input[type="checkbox"])),
  .settings-inset > label:not(:has(input[type="checkbox"])) {
    display: grid;
    gap: 6px;
    min-width: 0;
    color: var(--muted);
    font-size: 0.85rem;
  }

  label:has(input[type="checkbox"]) {
    padding-bottom: 0;
    min-width: 0;
  }

  input:not([type="checkbox"]):not([type="radio"]):not([type="color"]),
  select,
  textarea {
    max-width: 100%;
    min-width: 0;
  }

  input[type="file"] {
    width: 100%;
    font-size: 0.8rem;
  }

  button {
    max-width: 100%;
  }

  .settings-disclosure {
    min-width: 0;
    padding: 12px;
    border: 1px solid var(--border);
    border-radius: var(--radius-control, 11px);
  }

  .settings-disclosure[open] > :not(summary) {
    margin-top: 10px;
  }

  .settings-disclosure > summary {
    cursor: pointer;
    font-weight: 650;
  }

  output:empty {
    display: none;
  }

  @media (max-width: 760px) {
    .button-stack > button {
      flex: 1 1 135px;
    }

    > button,
    .settings-block > button,
    .settings-inset > button {
      width: 100%;
    }
  }
`;
