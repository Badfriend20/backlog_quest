import styled from "styled-components";
import { Button, Icon } from "../../../shared/ui";

export type QueueMode = "suggested" | "manual";

const Panel = styled.div`
  display: grid;
  gap: 10px;
  margin-bottom: 14px;
  > button {
    justify-content: space-between;
    text-align: left;
    padding: 12px;
  }
  > button > span {
    display: grid;
    gap: 4px;
    min-width: 0;
  }
  > button small {
    color: var(--muted);
    font-weight: 400;
    line-height: 1.4;
  }
  > button[aria-pressed="true"] {
    border-color: var(--purple);
    background: color-mix(in srgb, var(--purple) 10%, var(--panel));
  }
  > p {
    color: var(--muted);
    font-size: 0.84rem;
    line-height: 1.5;
    margin: 4px 0 0;
  }
`;

export function QueueModePicker({
  mode,
  deferPosition,
  onChange,
}: {
  mode: QueueMode;
  deferPosition: number;
  onChange(mode: QueueMode): void;
}) {
  return (
    <Panel>
      <p>Elige una vista. Puedes cambiarla sin cerrar este panel.</p>
      <Button
        aria-label="Sugerida"
        aria-pressed={mode === "suggested"}
        onClick={() => onChange("suggested")}
      >
        <span>
          <strong>Sugerida</strong>
          <small>Recomendaciones según puntuación, sin alterar tu orden manual.</small>
        </span>
        {mode === "suggested" && <Icon name="check" />}
      </Button>
      <Button
        aria-label="Manual"
        aria-pressed={mode === "manual"}
        onClick={() => onChange("manual")}
      >
        <span>
          <strong>Manual</strong>
          <small>
            Revisa la lista completa, sus prioridades, asignaciones y orden. Toca el número de
            posición para fijarla o liberarla.
          </small>
        </span>
        {mode === "manual" && <Icon name="check" />}
      </Button>
      <p>
        Aplazar manda a la posición {deferPosition}; terminar reorganiza según tu intención de
        repetición. Los filtros se comparten entre las dos vistas.
      </p>
      <p>
        La lupa global abre una ficha. Los filtros de Lista delimitan las actividades que quieres
        consultar u organizar.
      </p>
    </Panel>
  );
}
