import type { WorkspaceCatalogSelection, WorkspaceSource } from "../../../shared/kernel/workspaces";
import { Button, CheckRow, Stack } from "../../../shared/ui";

export function WorkspaceCatalogOptions({
  source,
  selection,
  onChange,
}: {
  source: WorkspaceSource;
  selection: WorkspaceCatalogSelection;
  onChange(value: WorkspaceCatalogSelection): void;
}) {
  const groups = [
    { key: "channelIds" as const, label: "Canales", items: source.channels },
    { key: "resourceIds" as const, label: "Recursos", items: source.resources },
    {
      key: "accessMethods" as const,
      label: "Formas de acceso",
      items: source.accessMethods.map(name => ({ id: name, name })),
    },
  ];
  function toggle(key: keyof WorkspaceCatalogSelection, id: string, checked: boolean) {
    onChange({
      ...selection,
      [key]: checked
        ? [...new Set([...selection[key], id])]
        : selection[key].filter(item => item !== id),
    });
  }
  return (
    <Stack>
      {groups.map(group => (
        <details key={group.key}>
          <summary>
            {group.label} · {selection[group.key].length} de {group.items.length}
          </summary>
          <div className="settings-block">
            {!group.items.length ? (
              <small>No hay opciones en el origen.</small>
            ) : (
              <>
                <Button
                  size="compact"
                  onClick={() =>
                    onChange({
                      ...selection,
                      [group.key]:
                        selection[group.key].length === group.items.length
                          ? []
                          : group.items.map(item => item.id),
                    })
                  }
                >
                  {selection[group.key].length === group.items.length
                    ? "Quitar todos"
                    : "Seleccionar todos"}
                </Button>
                {group.items.map(item => (
                  <CheckRow key={item.id}>
                    <input
                      type="checkbox"
                      checked={selection[group.key].includes(item.id)}
                      onChange={event => toggle(group.key, item.id, event.target.checked)}
                    />
                    <span>{item.name}</span>
                  </CheckRow>
                ))}
              </>
            )}
          </div>
        </details>
      ))}
    </Stack>
  );
}
