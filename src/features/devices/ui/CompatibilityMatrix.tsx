import { useState } from "react";
import styled from "styled-components";
import type { Channel, QuestData } from "../../../shared/kernel/quest";
import { Button, CardSurface } from "../../../shared/ui";

const Matrix = styled.div`
  overflow-x: auto;
  table {
    border-collapse: collapse;
    width: 100%;
  }
  th,
  td {
    padding: 10px;
    text-align: center;
    border-bottom: 1px solid var(--border);
  }
  th:first-child {
    text-align: left;
  }
`;
export function CompatibilityMatrix({
  data,
  onChange,
}: {
  data: QuestData;
  onChange(channels: Channel[]): void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <CardSurface>
      <Button aria-expanded={open} onClick={() => setOpen(value => !value)}>
        Matriz de compatibilidad {open ? "−" : "+"}
      </Button>
      {open && (
        <>
          <p>Las relaciones limitan las nuevas selecciones; no modifican el historial.</p>
          <Matrix>
            <table>
              <thead>
                <tr>
                  <th>Canal / recurso</th>
                  {data.platforms.map(resource => (
                    <th key={resource.id} scope="col">
                      {resource.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.catalogs.platforms.map(channel => (
                  <tr key={channel.id}>
                    <th scope="row">{channel.name}</th>
                    {data.platforms.map(resource => (
                      <td key={resource.id}>
                        <input
                          type="checkbox"
                          aria-label={`${channel.name} · ${resource.name}`}
                          checked={
                            channel.compatibleResourceIds === undefined ||
                            channel.compatibleResourceIds.includes(resource.id)
                          }
                          onChange={event => {
                            const ids =
                              channel.compatibleResourceIds ?? data.platforms.map(item => item.id);
                            onChange(
                              data.catalogs.platforms.map(item =>
                                item.id === channel.id
                                  ? {
                                      ...item,
                                      compatibleResourceIds: event.target.checked
                                        ? [...new Set([...ids, resource.id])]
                                        : ids.filter(id => id !== resource.id),
                                    }
                                  : item
                              )
                            );
                          }}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </Matrix>
        </>
      )}
    </CardSurface>
  );
}
