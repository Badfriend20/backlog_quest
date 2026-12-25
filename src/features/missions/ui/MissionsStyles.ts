import styled from "styled-components";
import { CheckRow } from "../../../shared/ui";

export const MissionsScope = styled.div`
  display: contents;

  .dashboard-mission-card {
    padding: 13px;
    border-top-width: 1px;
    border-top-color: var(--border);
  }
  .dashboard-mission-card h3 {
    font-size: 1.1rem;
    line-height: 1.3;
    margin-bottom: 4px;
  }
  .dashboard-mission-card p {
    min-height: 0;
    margin-bottom: 9px;
    font-size: 0.82rem;
  }
  .dashboard-mission-card .active-version {
    margin: 9px 0;
    border: 1px solid var(--border);
    border-radius: 10px;
    background: var(--panel-2);
  }
  .dashboard-mission-card .all-copies {
    margin: 8px 0 12px;
  }
  .mission-content-line {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    margin-bottom: 9px;
    color: var(--muted);
    font-size: 0.76rem;
  }
  .active-version {
    display: grid;
    gap: 3px;
    margin: 12px 0;
    padding: 9px 10px;
    border-left: 3px solid var(--green);
    background: rgba(126, 255, 162, 0.07);
  }
  .active-version > span {
    color: var(--green);
    font:
      700 0.65rem ui-monospace,
      SFMono-Regular,
      Menlo,
      monospace;
    text-transform: uppercase;
  }
  .active-version strong {
    font-size: 0.78rem;
    overflow-wrap: anywhere;
  }
  .all-copies {
    padding-right: 3px;
  }
  .action-menu {
    position: relative;
  }
  .action-menu > div {
    position: absolute;
    right: 0;
    bottom: calc(100% + 7px);
    z-index: 20;
    width: 220px;
    display: grid;
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: var(--radius-card);
    box-shadow: var(--shadow);
    padding: 6px;
  }
  .action-menu > div button {
    border: 0;
    background: transparent;
    color: var(--text);
    text-align: left;
    padding: 9px;
    min-height: 44px;
    border-radius: 8px;
    cursor: pointer;
  }
  .action-menu > div button:hover,
  .action-menu > div button:focus-visible {
    background: var(--panel-2);
  }
  .danger-text {
    color: var(--red) !important;
  }
  .occupied-warning {
    padding: 10px 12px;
    background: rgba(255, 164, 94, 0.09);
    border: 1px solid var(--orange);
    color: var(--text);
    font-size: 0.8rem;
  }
  .execution-blockers {
    display: grid;
    gap: 4px;
    border-radius: var(--radius-control);
  }
  .dependency-warning {
    padding: 10px 12px;
    border: 1px solid var(--orange);
    background: rgba(255, 164, 94, 0.09);
    color: var(--text);
    font-size: 0.8rem;
  }
  .occupied-warning ${CheckRow} {
    margin-top: 8px;
    padding-bottom: 0;
  }
  .compact-mode & .active-version {
    margin: 8px 0;
    padding: 7px 8px;
  }
  .mission-schedule-field {
    display: grid;
    gap: 12px;
  }
  .mission-schedule-list {
    display: grid;
    gap: 8px;
  }
  .mission-schedule-row {
    display: grid;
    gap: 12px;
    padding: 12px;
    border: 1px solid var(--border);
    border-radius: var(--radius-card);
    background: var(--panel-alt);
  }
  .mission-schedule-heading {
    display: flex;
    align-items: end;
    justify-content: space-between;
    gap: 12px;
  }
  .mission-schedule-heading label {
    flex: 1;
    max-width: 320px;
  }
  .weekday-toggles {
    display: grid;
    grid-template-columns: repeat(7, minmax(36px, 44px));
    gap: 7px;
  }
  .weekday-toggle {
    min-height: 38px;
    padding: 0;
    border: 1px solid var(--border);
    border-radius: 7px;
    background: var(--panel);
    color: var(--muted);
    font: inherit;
    font-weight: 800;
    cursor: pointer;
  }
  .weekday-toggle:hover {
    border-color: var(--cyan);
  }
  .weekday-toggle.active {
    border-color: var(--purple);
    background: var(--purple);
    color: var(--primary-text);
    box-shadow: none;
  }
  @media (max-width: 560px) {
    .mission-schedule-heading {
      align-items: stretch;
      flex-direction: column;
    }
    .mission-schedule-heading label {
      max-width: none;
    }
    .mission-schedule-heading > button {
      justify-self: start;
      align-self: start;
    }
    .weekday-toggles {
      grid-template-columns: repeat(7, minmax(32px, 1fr));
      gap: 4px;
    }
  }
  @media (max-width: 760px) {
    .action-menu > div {
      position: fixed;
      left: 14px;
      right: 14px;
      bottom: calc(76px + env(safe-area-inset-bottom));
      width: auto;
    }
  }
`;
