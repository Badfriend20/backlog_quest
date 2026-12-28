import styled, { keyframes } from "styled-components";

const reveal = keyframes`
  from { opacity: 0.7; }
  to { opacity: 1; }
`;

export const QueueScope = styled.div`
  display: contents;

  .queue-layout {
    display: grid;
    gap: 10px;
    min-width: 0;
  }
  @media (max-width: 760px) {
    .queue-layout {
      gap: 6px;
    }
  }
  .queue-summary {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    color: var(--muted);
    font-size: 0.8rem;
  }
  .queue-summary-actions {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    flex-wrap: wrap;
    gap: 6px;
  }
  .queue-summary > span {
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .queue-summary strong {
    color: var(--text);
    font-variant-numeric: tabular-nums;
  }
  .queue-section-heading {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px 10px;
    margin-bottom: 6px;
  }
  @media (max-width: 760px) {
    .queue-section-heading {
      margin-bottom: 4px;
    }
  }
  .queue-section-heading h2 {
    font-size: 1.12rem;
    line-height: 1.3;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 7px;
  }
  .queue-section-heading h2 small {
    font-size: 0.72rem;
    font-weight: 650;
    color: var(--muted);
    border: 1px solid var(--border);
    background: var(--panel);
    border-radius: 8px;
    padding: 4px 7px;
    font-variant-numeric: tabular-nums;
  }
  .queue-section-heading button {
    min-height: 44px;
  }
  .queue-tool-panel p {
    color: var(--muted);
    font-size: 0.84rem;
    line-height: 1.5;
  }
  .queue-tool-panel {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
  }
  .queue-tool-panel > :not(button) {
    width: 100%;
    min-width: 0;
  }
  .queue-tool-panel h3 {
    margin: 8px 0 0;
    font-size: 1rem;
  }
  .queue-tool-panel ol {
    padding-inline-start: 24px;
    overflow-wrap: anywhere;
    font-size: 0.84rem;
  }
  .queue-selection-list {
    max-height: 240px;
    overflow: auto;
    padding: 10px;
    border: 1px solid var(--border);
    border-radius: var(--radius-control);
  }
  .rotation-list,
  .full-queue {
    list-style: none;
    padding: 0;
    margin: 0;
    display: grid;
    gap: 8px;
    animation: ${reveal} var(--duration-normal) ease-out;
  }
  .rotation-empty {
    margin: 0;
    padding: 14px;
    color: var(--muted);
    border: 1px dashed var(--border);
    border-radius: var(--radius-card);
  }
  .queue-manual > .rotation-empty,
  .queue-manual > .queue-toolbar {
    margin-top: 8px;
  }
  .queue-toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
  }
  .queue-toolbar > span {
    color: var(--muted);
    font-size: 0.8rem;
    text-align: center;
  }
  .queue-toolbar button {
    padding-inline: 9px;
    font-size: 0.82rem;
  }
  .queue-row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-areas: "main main" "position action";
    align-items: center;
    gap: 10px;
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: var(--radius-card);
    padding: 12px;
  }
  .queue-main {
    grid-area: main;
    min-width: 0;
  }
  .queue-main h3 {
    font-size: 1rem;
    line-height: 1.3;
    margin: 0 0 4px;
    overflow-wrap: anywhere;
  }
  .queue-main > div:first-of-type {
    flex-wrap: wrap;
    margin-bottom: 4px;
  }
  .queue-position {
    grid-area: position;
    min-width: 0;
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
    align-items: center;
  }
  .queue-position > strong {
    min-width: 30px;
    height: 32px;
    padding-inline: 5px;
    display: grid;
    place-items: center;
    background: color-mix(in srgb, var(--purple) 13%, var(--panel));
    color: var(--text);
    border: 1px solid var(--purple);
    border-radius: 9px;
    font-size: 0.8rem;
    font-weight: 750;
    font-variant-numeric: tabular-nums;
  }
  .queue-topline-actions {
    display: flex;
    justify-content: flex-end;
    gap: 5px;
    flex-wrap: wrap;
    min-width: 0;
  }
  .queue-main p {
    margin: 0 0 4px;
    color: var(--muted);
    font-size: 0.8rem;
    overflow-wrap: anywhere;
  }
  .queue-main small {
    font-size: 0.76rem;
    overflow-wrap: anywhere;
  }
  .queue-dependency {
    display: block;
    margin-top: 6px;
    border-radius: 8px;
    overflow-wrap: anywhere;
  }
  .compact-mode & .queue-row {
    padding: 9px 11px;
  }
  .queue-actions {
    grid-area: action;
    min-width: 0;
    text-align: right;
  }
  .active-label {
    color: var(--green);
    font-size: 0.75rem;
    font-weight: 700;
  }
  @media (min-width: 1000px) {
    .queue-row {
      grid-template-columns: minmax(180px, auto) minmax(0, 1fr) auto;
      grid-template-areas: "position main action";
    }
  }
  @media (max-width: 520px) {
    .queue-row {
      grid-template-columns: minmax(0, 1fr);
      grid-template-areas: "main" "position" "action";
    }
    .queue-position > button {
      flex: 1;
    }
    .queue-actions > button {
      width: 100%;
    }
    .queue-actions {
      text-align: left;
    }
  }
`;
