import styled from "styled-components";

export const SettingsIndexScope = styled.div`
  display: grid;
  gap: 14px;
  min-width: 0;

  .settings-index-search {
    display: flex;
    align-items: center;
    gap: 8px;
    padding-inline: 12px;
    min-width: 0;
    color: var(--muted);
    border: 1px solid var(--border);
    border-radius: var(--radius-control);
    background: var(--input);
  }
  .settings-index-search:focus-within {
    border-color: var(--cyan);
  }
  .settings-index-search input {
    flex: 1;
    min-width: 0;
    width: 100%;
    border: 0;
    padding-inline: 0;
    background: transparent;
  }
  .settings-index-search svg,
  .settings-index-entry svg {
    flex-shrink: 0;
  }
  .settings-index-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 14px;
    align-items: start;
  }
  .settings-index-group h2 {
    font-size: 0.85rem;
    color: var(--muted);
    margin: 0 0 6px;
  }
  .settings-index-entries {
    border: 1px solid var(--border);
    border-radius: var(--radius-card);
    overflow: hidden;
    background: var(--panel);
  }
  .settings-index-entry {
    width: 100%;
    justify-content: space-between;
    text-align: left;
    padding: 10px 12px;
    min-height: 54px;
    border: 0;
    border-radius: 0;
    background: transparent;
  }
  .settings-index-entry + .settings-index-entry {
    border-top: 1px solid var(--border);
  }
  .settings-index-entry > span {
    display: grid;
    gap: 3px;
    min-width: 0;
  }
  .settings-index-entry strong {
    font-size: 0.9rem;
    overflow-wrap: anywhere;
  }
  .settings-index-entry small {
    font-size: 0.75rem;
    font-weight: 400;
    color: var(--muted);
    overflow-wrap: anywhere;
  }
  .settings-index-entry svg {
    color: var(--muted);
  }
  .settings-index-entry[data-danger="true"] strong {
    color: var(--red);
  }
  @media (max-width: 760px) {
    .settings-index-grid {
      grid-template-columns: minmax(0, 1fr);
    }
  }
`;
