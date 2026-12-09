import styled from "styled-components";

export const FilterSections = styled.div`
  display: grid;
  gap: 12px;
  min-width: 0;

  h3,
  h4 {
    margin: 0;
    font-size: 0.82rem;
    font-weight: 650;
  }
  .filter-visibility {
    margin-top: 12px;
    border-top: 1px solid var(--border);
    padding-top: 10px;
  }
  .filter-visibility > label + label {
    border-top: 1px solid var(--border);
  }
`;

export const FilterGrid = styled.section`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  min-width: 0;

  > label {
    display: grid;
    align-content: start;
    gap: 5px;
    min-width: 0;
    color: var(--muted);
    font-size: 0.8rem;
    overflow-wrap: anywhere;
  }
  > label > select,
  > label > input {
    width: 100%;
    min-width: 0;
    max-width: 100%;
    min-height: 44px;
    padding-inline: 9px;
  }
  .wide-field {
    grid-column: 1 / -1;
  }
  @media (max-width: 339px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;
