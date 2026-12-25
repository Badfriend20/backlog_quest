import styled, { keyframes } from "styled-components";

const revealMenu = keyframes`
  from { opacity: 0; translate: 0 4px; }
  to { opacity: 1; translate: 0 0; }
`;

export const RotationRecommendationRow = styled.li<{ $dashboard?: boolean }>`
  display: grid;
  grid-template-columns: 36px minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
  padding: 11px 13px;
  background: var(--panel);
  border: 1px solid var(--border);

  border-radius: var(--radius-card);
  details {
    margin-top: 8px;
  }
  dl {
    margin: 8px 0;
    display: grid;
    gap: 4px;
  }
  dl > div {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    font-size: 0.8rem;
  }
  dd {
    margin: 0;
    font-variant-numeric: tabular-nums;
  }
  .rotation-number {
    width: 30px;
    height: 30px;
    display: grid;
    place-items: center;
    background: color-mix(in srgb, var(--purple) 13%, var(--panel));
    color: var(--text);
    border: 1px solid var(--purple);
    border-radius: 10px;
    font:
      800 0.8rem ui-monospace,
      SFMono-Regular,
      Menlo,
      monospace;
  }
  .rotation-copy {
    min-width: 0;
  }
  .rotation-topline {
    flex-wrap: wrap;
    margin-bottom: 0;
  }
  .rotation-copy > strong {
    margin-top: 4px;
    overflow-wrap: anywhere;
  }
  .rotation-copy strong,
  .rotation-copy small {
    display: block;
  }
  .rotation-copy small {
    margin-top: 3px;
  }
  .rotation-reason {
    margin: 5px 0 0;
    color: var(--muted);
    font-size: 0.78rem;
  }
  .rotation-actions {
    display: flex;
    align-items: center;
    gap: 7px;
  }
  .rotation-move-menu {
    position: relative;
  }
  .rotation-move-menu > div {
    animation: ${revealMenu} var(--duration-fast) ease-out;
    position: absolute;
    right: 0;
    top: calc(100% + 7px);
    z-index: 20;
    width: 180px;
    display: grid;
    padding: 6px;
    border: 1px solid var(--border);
    background: var(--panel);
    box-shadow: var(--shadow);
    border-radius: var(--radius-control);
  }
  .rotation-move-menu strong {
    padding: 7px 9px 5px;
    color: var(--muted);
    font-size: 0.7rem;
    text-transform: uppercase;
  }
  .rotation-move-menu > div button {
    border: 0;
    background: transparent;
    color: var(--text);
    text-align: left;
    padding: 9px;
    min-height: 44px;
    border-radius: 8px;
    cursor: pointer;
  }
  .rotation-move-menu > div button:hover:not(:disabled) {
    background: var(--panel-2);
  }
  .rotation-move-menu > div button:disabled {
    cursor: not-allowed;
    opacity: 0.4;
  }
  ${({ $dashboard }) =>
    $dashboard &&
    `
    grid-template-columns: 30px minmax(0, 1fr);
    align-items: start;
    gap: 8px 10px;
    .rotation-copy > strong { margin-top: 5px; overflow-wrap: anywhere; }
    .rotation-actions { grid-column: 2; justify-self: stretch; }
    .rotation-actions > button:first-child { flex: 1; }
    .rotation-copy .quest-disclosure { margin-top: 8px; }
  `}
  @media (max-width: 520px) {
    grid-template-columns: 30px minmax(0, 1fr);
    align-items: start;
    gap: 8px 10px;

    .rotation-actions {
      grid-column: 2;
      justify-self: stretch;
    }
    .rotation-actions > button:first-child {
      flex: 1;
    }
    .rotation-move-menu > div {
      position: fixed;
      inset: auto 12px calc(76px + env(safe-area-inset-bottom)) 12px;
      width: auto;
      max-height: 60dvh;
      overflow: auto;
    }
  }
`;
