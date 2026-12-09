import styled from "styled-components";

export const DashboardScope = styled.div`
  display: contents;
  .dashboard-layout {
    display: grid;
    gap: 22px;
    min-width: 0;
  }
  .dashboard-layout > section,
  .dashboard-layout > section > div {
    min-width: 0;
  }
  .dashboard-section-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 4px 10px;
    margin-bottom: 10px;
  }
  .dashboard-section-heading h2 {
    font-size: 1.12rem;
    line-height: 1.3;
  }
  .dashboard-section-heading > button {
    padding-inline: 4px;
    font-size: 0.8rem;
  }
  .metric-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 10px;
  }
  .metric-card {
    padding: 12px;
    display: grid;
    gap: 5px;
    align-content: start;
    background: linear-gradient(
      150deg,
      color-mix(in srgb, var(--purple) 6%, var(--panel)),
      var(--panel)
    );
  }
  .metric-label {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 4px;
    color: var(--muted);
    font-size: 0.78rem;
    overflow-wrap: anywhere;
  }
  .metric-icon {
    display: grid;
    place-items: center;
    border-radius: 9px;
    width: 30px;
    height: 30px;
    flex: 0 0 auto;
    color: var(--purple);
    background: color-mix(in srgb, var(--purple) 10%, var(--panel));
  }
  .metric-card > strong {
    font-size: clamp(1.6rem, 4vw, 2.1rem);
    line-height: 1;
    font-weight: 750;
    font-variant-numeric: tabular-nums;
    color: var(--text);
  }
  .metric-card > small {
    font-size: 0.75rem;
    line-height: 1.3;
    overflow-wrap: anywhere;
  }
  .metric-card progress,
  .dashboard-goal progress {
    accent-color: var(--purple);
    width: 100%;
    height: 6px;
  }
  .dashboard-goals {
    display: grid;
    gap: 8px;
  }
  .dashboard-goal {
    display: grid;
    gap: 8px;
    padding: 12px;
  }
  .dashboard-goal > div {
    display: flex;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 8px;
  }
  .active-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 295px), 1fr));
    gap: 10px;
  }
  .two-column {
    display: grid;
    grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
    gap: 22px;
  }
  .two-column[data-single="true"] {
    grid-template-columns: 1fr;
  }
  .quest-list {
    list-style: none;
    padding: 0;
    margin: 0;
    display: grid;
    gap: 8px;
  }
  .platform-stack {
    display: grid;
    gap: 6px;
  }
  .platform-row {
    display: flex;
    justify-content: space-between;
    gap: 8px;
    align-items: center;
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: var(--radius-card);
    padding: 10px 12px;
  }
  .platform-row > div {
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .platform-row strong,
  .platform-row small {
    display: block;
  }
  .platform-row small {
    margin-top: 3px;
    font-size: 0.76rem;
  }
  .count-badge {
    display: grid;
    place-items: center;
    min-width: 30px;
    height: 30px;
    padding: 0 7px;
    border-radius: 9px;
    background: var(--panel-2);
    color: var(--cyan);
    font-weight: 750;
    font-variant-numeric: tabular-nums;
  }
  .empty-card {
    grid-column: 1 / -1;
    display: grid;
    gap: 8px;
    border-style: dashed;
    justify-items: start;
  }
  .empty-card h3,
  .empty-card p {
    margin: 0;
    min-height: 0;
  }
  .dashboard-empty {
    margin: 0;
    color: var(--muted);
    padding: 12px;
    border: 1px dashed var(--border);
    border-radius: var(--radius-card);
  }
  .activity-list {
    display: grid;
    gap: 8px;
  }
  .activity-list article {
    border-left: 2px solid var(--purple);
    background: var(--panel);
    padding: 10px 12px;
    border-radius: 0 10px 10px 0;
    overflow-wrap: anywhere;
  }
  .activity-list span {
    color: var(--muted);
    font-size: 0.7rem;
  }
  .activity-list p {
    margin: 4px 0 0;
    color: var(--text);
    font-size: 0.8rem;
    line-height: 1.4;
  }
  @media (max-width: 1180px) {
    .metric-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
  @media (max-width: 760px) {
    .dashboard-layout {
      gap: 18px;
    }
    .metric-grid {
      gap: 8px;
    }
    .two-column,
    .active-grid {
      grid-template-columns: 1fr;
    }
  }
`;

export const DashboardPickerPanel = styled.div`
  .dashboard-picker-count {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    margin-bottom: 8px;
  }
  .dashboard-picker-count strong {
    color: var(--cyan);
    font-variant-numeric: tabular-nums;
  }
  .dashboard-picker-hint {
    color: var(--muted);
    font-size: 0.8rem;
    margin-bottom: 6px;
  }
  .dashboard-picker-options {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 180px), 1fr));
    gap: 2px 20px;
  }
  .dashboard-picker-options label {
    border-bottom: 1px solid var(--border);
  }
`;
