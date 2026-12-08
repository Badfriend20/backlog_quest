import styled from "styled-components";

export const HistoryScope = styled.div`
  display: contents;

  .table-wrap {
    overflow-x: auto;
    overscroll-behavior-inline: contain;
    -webkit-overflow-scrolling: touch;
    border: 1px solid var(--border);
  }
  table {
    width: 100%;
    min-width: 1080px;
    border-collapse: collapse;
    background: var(--panel);
  }
  th,
  td {
    padding: 12px 13px;
    border-bottom: 1px solid var(--border);
    text-align: left;
    vertical-align: top;
  }
  th {
    background: var(--panel-2);
    color: var(--cyan);
    font:
      700 0.72rem ui-monospace,
      SFMono-Regular,
      Menlo,
      monospace;
    text-transform: uppercase;
  }
  td {
    color: var(--text);
    font-size: 0.85rem;
  }
  td:nth-child(5),
  td:nth-child(9) {
    white-space: nowrap;
  }
  td:nth-child(5) > *,
  td:nth-child(9) button {
    white-space: nowrap;
    overflow-wrap: normal;
    word-break: normal;
  }
  .history-mobile {
    display: none;
  }
  .history-toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }
  .history-filters {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 180px), 1fr));
    gap: 12px;
    margin-bottom: 16px;
  }
  .history-filters label {
    display: grid;
    gap: 6px;
  }
  .history-entry {
    padding: 16px;
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 16px;
  }
  .history-entry-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    margin-bottom: 10px;
  }
  .history-entry p {
    color: var(--muted);
    overflow-wrap: anywhere;
  }
  .table-wrap {
    border-radius: 16px;
  }
  .table-link {
    background: none;
    border: 0;
    color: var(--text);
    cursor: pointer;
    padding: 0;
    text-align: left;
    font-weight: 700;
  }
  .table-link:hover {
    color: var(--cyan);
  }
  @media (max-width: 760px) {
    .table-wrap {
      display: none;
    }
    .history-mobile {
      display: grid;
      gap: 12px;
    }
    .history-filters {
      grid-template-columns: 1fr;
    }
  }
`;
