import styled, { keyframes } from "styled-components";

const reveal = keyframes`
  from { opacity: 0.75; }
  to { opacity: 1; }
`;

export const LibraryScope = styled.div`
  min-width: 0;
  .library-layout,
  .library-results {
    display: grid;
    gap: 9px;
    min-width: 0;
  }
  .library-result-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    flex-wrap: wrap;
    min-width: 0;
  }
  .library-result-summary {
    min-width: 0;
  }
  .library-active-query {
    color: var(--muted);
    overflow-wrap: anywhere;
  }
  .library-result-heading h2 {
    font-size: 1.05rem;
    margin: 0;
  }
  .library-selection-count {
    margin: 0 0 8px;
    color: var(--cyan);
    font-weight: 650;
  }
  .bulk-edit-panel {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }
  .bulk-edit-panel > p {
    grid-column: 1 / -1;
    margin: 0;
    color: var(--muted);
  }
  .bulk-edit-panel label {
    display: grid;
    gap: 4px;
    min-width: 0;
    color: var(--muted);
    font-size: 0.8rem;
  }
  .bulk-edit-panel > button {
    align-self: end;
  }
  .library-result-heading > article {
    flex-basis: 100%;
    padding: 10px;
  }
  .library-tools {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 7px;
  }
  .library-grid-mode,
  .library-list-mode {
    gap: 8px;
    animation: ${reveal} var(--duration-normal) ease-out;
  }
  .library-activity-card {
    padding: 11px;
    gap: 8px;
    min-height: 0;
  }
  .library-activity-card:hover {
    transform: none;
  }
  .library-activity-card[data-selected="true"] {
    border-color: var(--cyan);
    background: var(--panel-2);
  }
  .library-card-open {
    display: grid;
    align-content: start;
    gap: 7px;
    min-width: 0;
  }
  .library-card-open:active {
    opacity: 0.8;
  }
  .library-list-mode .library-card-open:has(.library-cover) {
    grid-template-columns: minmax(80px, 120px) minmax(0, 1fr);
    align-items: start;
  }
  .library-list-mode .library-cover {
    grid-row: 1 / span 4;
    max-width: 120px;
    aspect-ratio: 16 / 9;
  }
  .library-card-open h3 {
    font-size: 0.96rem;
    line-height: 1.3;
    margin: 0;
    overflow-wrap: anywhere;
  }
  .library-cover {
    display: block;
    width: 100%;
    aspect-ratio: 16 / 9;
    object-fit: contain;
    border-radius: 8px;
  }
  .library-copy-summary {
    display: flex;
    align-items: flex-start;
    gap: 5px;
    color: var(--muted);
    font-size: 0.73rem;
    line-height: 1.4;
    overflow-wrap: anywhere;
  }
  .library-copy-summary svg {
    flex-shrink: 0;
  }
  .library-card-metrics {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 9px;
    font-size: 0.72rem;
    color: var(--muted);
  }
  .library-card-metrics strong {
    color: var(--text);
    font-variant-numeric: tabular-nums;
  }
  .library-card-note {
    min-height: 0;
    margin: 0;
    font-size: 0.8rem;
    overflow-wrap: anywhere;
  }
  .library-card-status {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    column-gap: 4px;
    margin: 0;
    min-width: 0;
  }
  .library-card-status > span {
    min-width: 0;
    justify-self: start;
  }
  .library-card-status > div {
    min-width: 0;
    justify-self: end;
  }
  .library-activity-card > button:last-child {
    min-height: 44px;
    padding-inline: 5px;
  }
  .library-active {
    color: var(--green);
    font-size: 0.76rem;
    font-weight: 650;
  }
`;
