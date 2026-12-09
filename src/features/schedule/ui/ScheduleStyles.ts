import styled, { keyframes } from "styled-components";

const expand = keyframes`
  from { opacity: 0; }
  to { opacity: 1; }
`;

export const ScheduleScope = styled.div`
  display: contents;

  .plan-layout,
  .plan-month {
    display: grid;
    gap: 12px;
    min-width: 0;
  }
  .plan-mode fieldset {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  .plan-mode button {
    min-width: 0;
    padding-inline: 5px;
    overflow-wrap: anywhere;
  }
  .plan-toolbar {
    display: grid;
    gap: 8px;
    min-width: 0;
    padding: 10px;
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: var(--radius-card);
  }
  .plan-period {
    display: grid;
    grid-template-columns: 44px minmax(0, 1fr) 44px;
    gap: 8px;
    align-items: center;
  }
  .plan-period h2 {
    margin: 0;
    text-align: center;
    font-size: 1rem;
    line-height: 1.3;
    overflow-wrap: anywhere;
  }
  .plan-period button {
    padding: 0;
  }
  .plan-toolbar-actions {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
  }
  .plan-toolbar-actions > button {
    padding-inline: 10px;
    font-size: 0.85rem;
  }
  .plan-date-picker {
    display: flex;
    flex: 1 1 150px;
    min-width: 0;
    align-items: center;
    gap: 6px;
    color: var(--muted);
    font-size: 0.78rem;
  }
  .plan-date-picker input {
    flex: 1;
    width: 100%;
    min-width: 0;
    padding-inline: 7px;
  }
  .plan-load {
    margin: 0;
    color: var(--muted);
    font-size: 0.85rem;
  }
  .plan-layout summary {
    min-height: 44px;
    padding: 10px 12px;
    color: var(--text);
    cursor: pointer;
    font-weight: 650;
    overflow-wrap: anywhere;
  }
  .plan-layout summary small {
    margin-inline-start: 8px;
    color: var(--muted);
    font-weight: 400;
  }
  .plan-layout details {
    min-width: 0;
    scroll-margin-top: 90px;
  }
  .plan-layout details[open] > :not(summary) {
    animation: ${expand} var(--duration-normal) ease-out;
  }
  .plan-layout details > p {
    margin: 0 12px 10px;
    color: var(--muted);
  }
  .plan-exceptions,
  .plan-help {
    border: 1px solid var(--border);
    border-radius: var(--radius-card);
    background: var(--panel);
  }
  .plan-exceptions > article {
    margin: 0 8px 8px;
  }
  .plan-layout .plan-mission-manager {
    padding: 0;
  }
  .plan-mission-manager[open] .plan-mission-list {
    padding: 0 10px 10px;
  }
  @media (max-width: 430px) {
    .plan-toolbar-actions .plan-date-picker {
      flex-basis: 100%;
      order: 1;
    }
    .plan-toolbar-actions > button {
      flex: 1;
    }
  }

  .schedule-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 165px), 1fr));
    gap: 9px;
  }
  .schedule-grid.agenda-list {
    grid-template-columns: 1fr;
  }
  .agenda-list .schedule-date {
    display: grid;
    grid-template-columns: 1fr auto;
  }
  .agenda-list .schedule-date small {
    grid-column: 1/-1;
  }
  .agenda-list .schedule-mission {
    width: 100%;
  }
  .plan-mission-manager {
    padding: 16px;
    border: 1px solid var(--border);
    border-radius: var(--radius-card);
    background: var(--panel);
  }
  .plan-mission-list {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
    gap: 8px;
  }
  .plan-mission-row {
    display: flex;
    min-width: 0;
    flex-direction: column;
    align-items: stretch;
    gap: 12px;
    padding: 10px 12px;
    border: 1px solid var(--border);
    border-radius: var(--radius-card);
    background: var(--panel-2);
  }
  .plan-mission-row > div:first-child {
    display: grid;
    min-width: 0;
    gap: 3px;
  }
  .plan-mission-row > div:first-child strong {
    overflow-wrap: anywhere;
  }
  .plan-mission-row > div:first-child span {
    overflow-wrap: anywhere;
    color: var(--muted);
    font-size: 0.78rem;
  }
  .plan-mission-meta {
    color: var(--muted);
    font-size: 0.78rem;
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .plan-mission-meta span {
    padding: 4px 6px;
    border: 1px solid var(--border);
  }
  .plan-mission-meta .unscheduled-label {
    border-color: var(--orange);
    color: var(--orange);
  }
  .plan-mission-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-self: flex-start;
    margin-top: auto;
  }
  .schedule-card {
    padding: 12px;
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: var(--radius-card);
    min-width: 0;
  }
  .schedule-date {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    padding-bottom: 9px;
    border-bottom: 1px solid var(--border);
  }
  .schedule-date small {
    flex-basis: 100%;
    color: var(--muted);
  }
  .schedule-date button {
    min-height: 44px;
  }
  .schedule-date span {
    color: var(--muted);
    font-size: 0.72rem;
  }
  .schedule-card > small {
    display: block;
    margin-top: 11px;
  }
  .schedule-card > p {
    margin: 8px 0 0;
    color: var(--muted);
    font-size: 0.76rem;
  }
  .schedule-slot {
    margin-top: 11px;
  }
  .schedule-slot span,
  .schedule-slot strong {
    display: block;
  }
  .schedule-slot span {
    color: var(--cyan);
    font:
      700 0.67rem ui-monospace,
      SFMono-Regular,
      Menlo,
      monospace;
    text-transform: uppercase;
  }
  .schedule-slot strong {
    margin-top: 3px;
    overflow-wrap: anywhere;
    font-size: 0.83rem;
  }
  @media (max-width: 1180px) {
    .schedule-grid {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }
  }
  @media (max-width: 760px) {
    .schedule-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
  @media (max-width: 430px) {
    .schedule-grid {
      grid-template-columns: 1fr;
    }
  }

  .schedule-mission {
    display: grid;
    gap: 3px;
    width: 100%;
    margin-top: 10px;
    padding: 9px;
    border: 1px solid var(--border);
    background: var(--panel-2);
    color: var(--text);
    text-align: left;
  }
  .schedule-mission:hover {
    border-color: var(--cyan);
  }
  .schedule-mission-open {
    display: grid;
    gap: 3px;
    width: 100%;
    padding: 0;
    border: 0;
    background: transparent;
    color: inherit;
    text-align: left;
    cursor: pointer;
  }
  .schedule-mission span {
    color: var(--cyan);
    font:
      700 0.65rem ui-monospace,
      SFMono-Regular,
      Menlo,
      monospace;
    text-transform: uppercase;
  }
  .schedule-mission strong {
    font-size: 0.8rem;
    overflow-wrap: anywhere;
  }
  .schedule-mission small {
    font-size: 0.68rem;
  }
  .schedule-mission-finish {
    justify-self: start;
    margin-top: 5px;
    padding: 5px 7px;
    border: 1px solid var(--purple);
    background: var(--panel-3);
    color: var(--text);
    font:
      700 0.68rem ui-monospace,
      SFMono-Regular,
      Menlo,
      monospace;
    cursor: pointer;
  }
  .schedule-rest {
    display: grid;
    gap: 3px;
    margin-top: 12px;
    color: var(--muted);
  }
  .schedule-rest span {
    font-size: 0.8rem;
  }
`;
