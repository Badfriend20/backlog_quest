import styled from "styled-components";

export const ScheduleScope = styled.div`
  min-width: 0;
  .plan-layout {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 10px;
    min-width: 0;
  }
  .plan-calendar-surface,
  .plan-day-detail {
    display: grid;
    gap: 10px;
    min-width: 0;
    padding: 12px;
    align-content: start;
  }
  .plan-toolbar {
    display: grid;
    grid-template-columns: 44px minmax(0, 1fr) 44px;
    gap: 6px;
    align-items: center;
  }
  .plan-toolbar h2 {
    font-size: 1.1rem;
    text-align: center;
    text-transform: capitalize;
    overflow-wrap: anywhere;
    margin: 0;
  }
  .plan-toolbar button {
    padding: 0;
  }
  .plan-calendar-grid {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: 3px;
  }
  .plan-weekday {
    text-align: center;
    color: var(--muted);
    font-size: 0.73rem;
    padding-block: 3px;
  }
  .plan-calendar-grid button {
    display: grid;
    grid-template-rows: auto 12px;
    justify-items: center;
    align-content: center;
    min-width: 0;
    min-height: 44px;
    gap: 2px;
    padding: 2px;
    border: 1px solid transparent;
    background: transparent;
    font-size: 0.88rem;
  }
  .plan-calendar-grid button[data-scheduled="true"] {
    background: var(--panel-2);
    border-color: var(--border);
  }
  .plan-calendar-grid button[aria-current="date"] {
    border-color: var(--cyan);
  }
  .plan-calendar-grid button[aria-pressed="true"] {
    background: var(--purple);
    border-color: var(--purple);
    color: var(--primary-text, #140b22);
  }
  .plan-calendar-grid button:disabled {
    opacity: 0.42;
  }
  .plan-day-count {
    display: grid;
    place-items: center;
    min-width: 13px;
    height: 12px;
    padding-inline: 2px;
    border-radius: 4px;
    background: var(--cyan);
    color: var(--primary-text, #140b22);
    font-size: 0.65rem;
    font-weight: 700;
    line-height: 1;
  }
  button[aria-pressed="true"] .plan-day-count {
    background: var(--primary-text, #140b22);
    color: var(--purple);
  }
  .plan-empty-dot {
    color: inherit;
    line-height: 12px;
    opacity: 0.5;
  }
  .plan-calendar-summary {
    border-top: 1px solid var(--border);
    padding-top: 8px;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
  }
  .plan-calendar-summary > div,
  .plan-day-heading > div {
    display: grid;
    gap: 4px;
    min-width: 0;
  }
  .plan-calendar-summary small,
  .plan-day-heading small,
  .plan-footer small,
  .plan-empty-day {
    color: var(--muted);
    font-size: 0.78rem;
    margin: 0;
  }
  .plan-day-heading h2 {
    font-size: 1rem;
    margin: 0;
  }
  .plan-session {
    justify-content: space-between;
    text-align: left;
    padding: 9px;
  }
  .plan-session > span {
    display: grid;
    gap: 3px;
    min-width: 0;
  }
  .plan-session small {
    color: var(--muted);
    font-size: 0.74rem;
    font-weight: 400;
  }
  .plan-session strong {
    font-size: 0.85rem;
    overflow-wrap: anywhere;
  }
  .plan-session svg {
    flex-shrink: 0;
  }
  .plan-exceptions {
    border-top: 1px solid var(--border);
    min-width: 0;
  }
  .plan-exceptions summary {
    min-height: 44px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    cursor: pointer;
    list-style: none;
    color: var(--cyan);
    font-size: 0.85rem;
    font-weight: 650;
  }
  .plan-exceptions summary::-webkit-details-marker {
    display: none;
  }
  .plan-exceptions[open] summary svg {
    transform: rotate(180deg);
  }
  .plan-exceptions > p {
    color: var(--muted);
    font-size: 0.78rem;
  }
  .plan-exceptions > article {
    display: grid;
    gap: 8px;
    padding: 10px;
  }
  .plan-footer {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 4px;
  }
  @media (min-width: 1100px) {
    .plan-layout {
      grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
      align-items: start;
    }
    .plan-footer {
      grid-column: 1 / -1;
    }
    .plan-calendar-grid button {
      min-height: 58px;
    }
  }
  @media (max-width: 383px) {
    .plan-calendar-surface {
      padding: 8px;
    }
    .plan-calendar-grid {
      gap: 2px;
    }
  }
`;
