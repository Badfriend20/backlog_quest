import { useEffect, useState, type ReactNode } from "react";
import styled from "styled-components";
import { Button } from "../atoms/Button";
import { Icon } from "../atoms/Icon";
import { Modal } from "./Modal";
const Toolbar = styled.div<{ $compact: boolean }>`
  display: flex;
  gap: 10px;
  align-items: end;
  flex-wrap: wrap;
  > label {
    flex: 1;
    min-width: min(100%, 180px);
    display: grid;
    gap: 6px;
    color: var(--muted);
    font-size: 0.82rem;
  }
  ${({ $compact }) =>
    $compact &&
    `
    gap: 6px;
    align-items: center;
    > label {
      min-width: 0;
      display: flex;
      align-items: center;
      gap: 7px;
      padding-inline: 10px;
      background: var(--input);
      border: 1px solid var(--border);
      border-radius: var(--radius-control);
    }
    > label:focus-within { border-color: var(--cyan); }
    > label input {
      border: 0;
      padding-inline: 0;
      background: transparent;
    }
    > button {
      min-height: 44px;
      padding-inline: 10px;
      font-size: 0.82rem;
    }
  `}
`;
const SheetBody = styled.div`
  display: grid;
  gap: 14px;
  min-width: 0;

  > .search-field {
    display: grid;
    gap: 6px;
    min-width: 0;
    color: var(--muted);
    font-size: 0.82rem;
  }
`;

const SheetActions = styled.div`
  position: sticky;
  bottom: 0;
  z-index: 1;
  display: flex;
  align-items: stretch;
  gap: 8px;
  padding-block: 10px 2px;
  background: var(--panel);
  border-top: 1px solid var(--border);

  > button {
    min-height: 44px;
  }
  > button:last-child {
    flex: 1;
    min-width: 0;
  }
`;

export function ResponsiveFilters({
  search,
  children,
  count,
  onClear,
  compact = false,
  searchInPanel = false,
}: {
  search: ReactNode;
  children: ReactNode;
  count: number;
  onClear(): void;
  compact?: boolean;
  searchInPanel?: boolean;
}) {
  const [mobile, setMobile] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(max-width:760px)").matches
  );
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(max-width:760px)");
    const changed = () => setMobile(media.matches);
    media.addEventListener("change", changed);
    return () => media.removeEventListener("change", changed);
  }, []);
  return (
    <div>
      <Toolbar $compact={compact}>
        {!searchInPanel && search}
        {(mobile || compact) && (
          <Button aria-expanded={open} onClick={() => setOpen(true)}>
            <Icon name="filter" />
            Filtros{count > 0 ? ` (${count})` : ""}
          </Button>
        )}
        {count > 0 && !compact && (
          <Button variant="text" onClick={onClear}>
            Limpiar
          </Button>
        )}
      </Toolbar>
      {!mobile && !compact && <div style={{ marginTop: 12 }}>{children}</div>}
      {(mobile || compact) && open && (
        <Modal size="sheet" eyebrow="COLECCIÓN" title="Filtros" onClose={() => setOpen(false)}>
          {compact ? (
            <SheetBody>
              {searchInPanel && search}
              {children}
              <SheetActions>
                {count > 0 && (
                  <Button variant="text" onClick={onClear}>
                    Limpiar filtros
                  </Button>
                )}
                <Button variant="primary" onClick={() => setOpen(false)}>
                  Ver resultados
                </Button>
              </SheetActions>
            </SheetBody>
          ) : (
            <>
              {searchInPanel && search}
              {children}
              <Button fullWidth variant="primary" onClick={() => setOpen(false)}>
                Ver resultados
              </Button>
            </>
          )}
        </Modal>
      )}
    </div>
  );
}
