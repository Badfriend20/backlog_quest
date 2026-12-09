import { useEffect, useState, type ReactNode } from "react";
import styled from "styled-components";
import { Button } from "../atoms/Button";
import { Icon } from "../atoms/Icon";
import { Modal } from "./Modal";
const Toolbar = styled.div`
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
`;
export function ResponsiveFilters({
  search,
  children,
  count,
  onClear,
}: {
  search: ReactNode;
  children: ReactNode;
  count: number;
  onClear(): void;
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
      <Toolbar>
        {search}
        {mobile && (
          <Button aria-expanded={open} onClick={() => setOpen(true)}>
            <Icon name="filter" />
            Filtros{count > 0 ? ` (${count})` : ""}
          </Button>
        )}
        {count > 0 && (
          <Button variant="text" onClick={onClear}>
            Limpiar
          </Button>
        )}
      </Toolbar>
      {!mobile && <div style={{ marginTop: 12 }}>{children}</div>}
      {mobile && open && (
        <Modal size="sheet" eyebrow="COLECCIÓN" title="Filtros" onClose={() => setOpen(false)}>
          {children}
          <Button fullWidth variant="primary" onClick={() => setOpen(false)}>
            Ver resultados
          </Button>
        </Modal>
      )}
    </div>
  );
}
