import styled from "styled-components";

export const SimulatorPanel = styled.div`
  display: grid;
  gap: 14px;
  min-width: 0;
  h3 {
    font-size: 0.95rem;
    margin: 0;
  }
  .sim-hint {
    color: var(--muted);
    font-size: 0.8rem;
    line-height: 1.45;
    margin: 0;
  }
  .sim-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 5px;
  }
  .sim-heading button {
    min-height: 44px;
    font-size: 0.76rem;
  }
  .sim-date {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    align-items: center;
    gap: 8px;
    font-size: 0.84rem;
  }
  .sim-date input {
    min-width: 0;
    max-width: 100%;
  }
  .sim-filters {
    display: grid;
    gap: 8px;
    min-width: 0;
  }
  .sim-actions {
    position: sticky;
    bottom: 0;
    z-index: 1;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
    padding: 10px 0 2px;
    background: var(--panel);
    border-top: 1px solid var(--border);
  }
  .sim-actions > button {
    min-height: 44px;
    padding-inline: 8px;
    font-size: 0.83rem;
  }
  @media (max-width: 339px) {
    .sim-date,
    .sim-actions {
      grid-template-columns: minmax(0, 1fr);
    }
  }
`;

export const WeightGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  margin-top: 8px;
  .weight-field {
    min-width: 0;
    padding: 7px;
    border: 1px solid var(--border);
    border-radius: var(--radius-control);
    background: var(--panel-2);
  }
  .weight-label {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 2px;
    min-height: 44px;
    margin-bottom: 3px;
  }
  .weight-label label {
    min-width: 0;
    color: var(--text);
    font-size: 0.78rem;
    line-height: 1.25;
    overflow-wrap: anywhere;
  }
  .weight-label button {
    flex: 0 0 44px;
    color: var(--cyan);
    background: transparent;
    border-color: transparent;
  }
  .weight-label button[aria-expanded="true"] {
    background: var(--panel-3);
    border-color: var(--cyan);
  }
  input {
    font-variant-numeric: tabular-nums;
    min-height: 44px;
  }
  .weight-help {
    grid-column: 1 / -1;
    padding: 10px;
    border: 1px solid var(--border);
    border-left: 3px solid var(--cyan);
    border-radius: var(--radius-control);
    background: var(--panel-2);
    font-size: 0.82rem;
    line-height: 1.5;
  }
  .weight-help p {
    color: var(--muted);
    margin: 4px 0 0;
  }
  @media (max-width: 339px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const ComparisonPanel = styled.section`
  display: grid;
  gap: 8px;
  min-width: 0;
  .comparison-stats {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 6px;
  }
  .comparison-stats > span {
    display: grid;
    gap: 3px;
    padding: 8px 6px;
    border: 1px solid var(--border);
    border-radius: var(--radius-control);
    color: var(--muted);
    font-size: 0.7rem;
    text-align: center;
    overflow-wrap: anywhere;
  }
  .comparison-stats strong {
    color: var(--text);
    font-size: 1.1rem;
    font-variant-numeric: tabular-nums;
  }
  fieldset {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .comparison-list {
    display: grid;
    gap: 7px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .comparison-list > li {
    min-width: 0;
    padding: 10px;
    border: 1px solid var(--border);
    border-radius: var(--radius-control);
    background: var(--panel-2);
  }
  .comparison-title {
    display: flex;
    justify-content: space-between;
    align-items: start;
    gap: 8px;
    margin-bottom: 7px;
    font-size: 0.88rem;
  }
  .comparison-title > strong {
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .comparison-movement {
    display: flex;
    align-items: center;
    flex-shrink: 0;
    gap: 3px;
    color: var(--muted);
    font-size: 0.72rem;
    padding: 4px 6px;
    border: 1px solid var(--border);
    border-radius: 8px;
    white-space: nowrap;
  }
  .comparison-movement[data-tone="up"] {
    color: var(--green);
  }
  .comparison-movement[data-tone="down"] {
    color: var(--orange);
  }
  .comparison-values {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
    align-items: center;
    gap: 5px 8px;
    font-variant-numeric: tabular-nums;
  }
  .comparison-values > div {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px 7px;
    min-width: 0;
    font-size: 0.78rem;
  }
  .comparison-values > div > small {
    flex-basis: 100%;
    font-size: 0.72rem;
  }
  .comparison-values > div > strong {
    color: var(--cyan);
    font-size: 0.78rem;
  }
  .comparison-delta {
    grid-column: 1 / -1;
    font-size: 0.72rem;
  }
`;
