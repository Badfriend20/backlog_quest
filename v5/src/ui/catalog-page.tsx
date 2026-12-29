import { termsFor } from "./labels";
import { CoverField, coverSource } from "./cover-field";
import { useState } from "react";
import type {
  Catalogs,
  Environment,
  Resource,
  Platform,
  Method,
  Slot,
  SpaceDocument,
} from "../domain/model";
import type { Workspace } from "../application/workspace";
import { id } from "../application/commands";
import {
  applyCatalog,
  catalogImpact,
  catalogLabels,
  previewCatalog,
  saveCatalog,
} from "../application/catalogs";
import type {
  CatalogAction,
  CatalogItem,
  CatalogKey,
  CatalogPreview,
} from "../application/catalogs";
import { Button, Dialog, Empty, Field } from "./primitives";
import { Check, PolicyFields, PriorityField, priorityName } from "./core-shared";
import type { StageProps } from "./core-shared";
const categories = Object.keys(catalogLabels) as CatalogKey[];
const create = (key: CatalogKey): CatalogItem =>
  key === "resources" ? { id: id(), name: "", priority: "normal" } : { id: id(), name: "" };
const categoryNames = {
  structural: "Relaciones y reglas",
  future: "Planes y preferencias",
  open: "Ejecuciones en uso",
  historical: "Referencias históricas",
};
export function CatalogPage({
  space,
  workspace,
  busy,
  error,
  commit,
  onBack,
}: { space: SpaceDocument; workspace: Workspace; onBack: () => void } & StageProps) {
  const [key, setKey] = useState<CatalogKey>("resources"),
    [query, setQuery] = useState(""),
    [item, setItem] = useState<CatalogItem | null>(null),
    [manage, setManage] = useState<CatalogItem | null>(null);
  const list = (space.catalogs[key] as CatalogItem[]).filter(x =>
    [x.name, ...(x.aliases ?? [])].join(" ").toLowerCase().includes(query.toLowerCase())
  );
  return (
    <>
      <div className="result-row">
        <h1>Catálogos</h1>
        <Button onClick={onBack}>Volver</Button>
      </div>
      <section className="panel">
        <Field label="Tipo de catálogo">
          <select
            value={key}
            onChange={e => {
              setKey(e.target.value as CatalogKey);
              setQuery("");
            }}
          >
            {categories.map(c => (
              <option key={c} value={c}>
                {(
                  {
                    resources: termsFor(space).resources,
                    environments: termsFor(space).environments,
                    platforms: termsFor(space).platforms,
                  } as Partial<Record<CatalogKey, string>>
                )[c] ?? catalogLabels[c]}
              </option>
            ))}
          </select>
        </Field>
        <p>
          El equipo físico es independiente de sus entornos. Una plataforma o método describe el
          acceso, no la máquina.
        </p>
        <div className="toolbar">
          <Field label="Buscar catálogo">
            <input value={query} onChange={e => setQuery(e.target.value)} />
          </Field>
          <Button variant="primary" onClick={() => setItem(create(key))}>
            + Crear
          </Button>
        </div>
      </section>
      {!list.length ? (
        <Empty title="Sin registros" description="Crea un elemento solo cuando lo necesites." />
      ) : (
        list.map(x => (
          <article className="panel" key={x.id}>
            {coverSource(x.cover) && (
              <img
                className="catalog-cover"
                src={x.cover}
                alt=""
                loading="lazy"
                referrerPolicy="no-referrer"
                onError={e => {
                  e.currentTarget.hidden = true;
                }}
              />
            )}
            <div className="result-row">
              <strong>{x.name}</strong>
              <span className="pill">{x.retired ? "Retirado" : "Activo"}</span>
            </div>
            {key === "resources" && (
              <>
                <p>
                  {(x as Resource).environmentIds === undefined
                    ? "Entornos por definir"
                    : (x as Resource).environmentIds?.length
                      ? space.catalogs.environments
                          .filter(e => (x as Resource).environmentIds?.includes(e.id))
                          .map(e => e.name)
                          .join(" · ")
                      : "Sin entorno separado"}
                </p>
                <Field label="Prioridad de uso">
                  <select
                    value={(x as Resource).priority}
                    disabled={busy}
                    onChange={e =>
                      void commit(
                        w =>
                          saveCatalog(w, "resources", {
                            ...x,
                            priority: e.target.value as Resource["priority"],
                          } as Resource),
                        "Prioridad de recurso guardada."
                      )
                    }
                  >
                    {(["critical", "high", "normal", "low"] as const).map(p => (
                      <option value={p} key={p}>
                        {priorityName(space, p)}
                      </option>
                    ))}
                  </select>
                </Field>
              </>
            )}
            <small>{catalogImpact(space, key, x.id)} referencias</small>
            <div className="actions">
              <Button onClick={() => setItem(x)}>Editar</Button>
              <Button onClick={() => setManage(x)}>Administrar relaciones</Button>
              {x.retired && (
                <Button
                  disabled={busy}
                  onClick={() =>
                    void commit(
                      w => saveCatalog(w, key, { ...x, retired: false }),
                      "Elemento restaurado."
                    )
                  }
                >
                  Restaurar
                </Button>
              )}
            </div>
          </article>
        ))
      )}
      {item && (
        <CatalogEditor
          key={item.id}
          space={space}
          category={key}
          item={item}
          busy={busy}
          error={error}
          onClose={() => setItem(null)}
          onSave={async (v, additions) => {
            if (await commit(w => saveCatalog(w, key, v, additions), "Catálogo guardado."))
              setItem(null);
          }}
        />
      )}
      {manage && (
        <ImpactEditor
          workspace={workspace}
          space={space}
          category={key}
          item={manage}
          busy={busy}
          error={error}
          onClose={() => setManage(null)}
          onConfirm={async p => {
            if (
              await commit(
                w => applyCatalog(w, p),
                "Operación aplicada. Puedes recuperar la revisión anterior en Configuración."
              )
            )
              setManage(null);
          }}
        />
      )}
    </>
  );
}
function CatalogEditor({
  space,
  category,
  item,
  busy,
  error,
  onClose,
  onSave,
}: {
  space: SpaceDocument;
  category: CatalogKey;
  item: CatalogItem;
  busy: boolean;
  error: React.ReactNode;
  onClose: () => void;
  onSave: (v: CatalogItem, additions: Partial<Catalogs>) => Promise<void>;
}) {
  const [draft, setDraft] = useState(structuredClone(item)),
    [alias, setAlias] = useState((item.aliases ?? []).join(", ")),
    [newEnv, setNewEnv] = useState(""),
    [created, setCreated] = useState<Environment[]>([]);
  const [envMode, setEnvMode] = useState<"unknown" | "none" | "known">(
    (item as Resource).environmentIds === undefined
      ? "unknown"
      : (item as Resource).environmentIds!.length
        ? "known"
        : "none"
  );
  const r = draft as Resource,
    p = draft as Platform,
    m = draft as Method,
    t = draft as Slot;
  const set = (patch: Partial<CatalogItem>) => setDraft(x => ({ ...x, ...patch }));
  const temporary = {
    ...space,
    catalogs: { ...space.catalogs, environments: [...space.catalogs.environments, ...created] },
  };
  const clean = () => {
    const v = {
      ...draft,
      name: draft.name.trim(),
      aliases: [
        ...new Set(
          alias
            .split(",")
            .map(x => x.trim())
            .filter(Boolean)
        ),
      ],
    };
    if (category === "resources") {
      const resource = v as Resource;
      if (envMode === "unknown") delete resource.environmentIds;
      else if (envMode === "none") resource.environmentIds = [];
      else if (!resource.environmentIds?.length) return;
    }
    return v;
  };
  return (
    <Dialog
      title={item.name ? `Editar ${item.name}` : "Crear catálogo"}
      onClose={onClose}
      busy={busy}
      dirty={
        JSON.stringify(draft) !== JSON.stringify(item) ||
        created.length > 0 ||
        alias !== (item.aliases ?? []).join(", ")
      }
      footer={
        <Button variant="primary" form="catalog-form" type="submit" disabled={busy}>
          Guardar
        </Button>
      }
    >
      <form
        id="catalog-form"
        onSubmit={e => {
          e.preventDefault();
          const value = clean();
          if (value) void onSave(value, { environments: created });
        }}
      >
        <Field label="Nombre">
          <input required value={draft.name} onChange={e => set({ name: e.target.value })} />
        </Field>
        <Field label="Alias separados por coma">
          <input value={alias} onChange={e => setAlias(e.target.value)} />
        </Field>
        <CoverField
          value={draft.cover}
          onChange={cover =>
            setDraft(old => {
              const next = { ...old };
              if (cover) next.cover = cover;
              else delete next.cover;
              return next;
            })
          }
        />
        <Field label="Notas">
          <textarea value={draft.notes ?? ""} onChange={e => set({ notes: e.target.value })} />
        </Field>
        {category === "resources" && (
          <>
            <Field label="Tipo de recurso">
              <input
                value={r.kind ?? ""}
                onChange={e => {
                  const n = { ...r };
                  if (e.target.value.trim()) n.kind = e.target.value;
                  else delete n.kind;
                  setDraft(n);
                }}
              />
            </Field>
            <PriorityField
              space={space}
              value={r.priority}
              onChange={priority => setDraft({ ...r, priority })}
            />
            <Field label="Inventario de entornos">
              <select value={envMode} onChange={e => setEnvMode(e.target.value as typeof envMode)}>
                <option value="unknown">Por definir</option>
                <option value="none">No usa entorno separado</option>
                <option value="known">Entornos conocidos</option>
              </select>
            </Field>
            {envMode === "known" && (
              <>
                <div className="inset">
                  {temporary.catalogs.environments
                    .filter(x => !x.retired || r.environmentIds?.includes(x.id))
                    .map(env => (
                      <Check
                        key={env.id}
                        label={env.name}
                        checked={!!r.environmentIds?.includes(env.id)}
                        onChange={v =>
                          setDraft({
                            ...r,
                            environmentIds: v
                              ? [...new Set([...(r.environmentIds ?? []), env.id])]
                              : (r.environmentIds?.filter(i => i !== env.id) ?? []),
                          })
                        }
                      />
                    ))}
                </div>
                {!r.environmentIds?.length && (
                  <p role="alert">
                    Selecciona al menos un entorno o cambia el inventario a Por definir.
                  </p>
                )}
                <Field label="Nuevo entorno">
                  <input value={newEnv} onChange={e => setNewEnv(e.target.value)} />
                </Field>
                <Button
                  onClick={() => {
                    if (!newEnv.trim()) return;
                    const v = { id: id(), name: newEnv.trim() };
                    setCreated(old => [...old, v]);
                    setDraft({ ...r, environmentIds: [...(r.environmentIds ?? []), v.id] });
                    setNewEnv("");
                  }}
                >
                  Agregar entorno al borrador
                </Button>
              </>
            )}
          </>
        )}
        {category === "platforms" && (
          <PolicyFields
            space={temporary}
            value={p.compatibility}
            onChange={v => {
              const n = { ...p };
              if (v && v.default !== "inherit") n.compatibility = v as Platform["compatibility"];
              else delete n.compatibility;
              setDraft(n);
            }}
          />
        )}
        {category === "accessMethods" && (
          <>
            <Field label="Etiqueta visible">
              <input
                value={m.displayLabel ?? ""}
                onChange={e => {
                  const n = { ...m };
                  if (e.target.value.trim()) n.displayLabel = e.target.value;
                  else delete n.displayLabel;
                  setDraft(n);
                }}
              />
            </Field>
            <Check
              label="Ocultar etiqueta"
              checked={!!m.hideLabel}
              onChange={hideLabel => setDraft({ ...m, hideLabel })}
            />
          </>
        )}
        {category === "slots" && (
          <>
            <Field label="Desde">
              <input
                type="time"
                value={t.startsAt ?? ""}
                onChange={e => {
                  const n = { ...t };
                  if (e.target.value) n.startsAt = e.target.value;
                  else delete n.startsAt;
                  setDraft(n);
                }}
              />
            </Field>
            <Field label="Hasta">
              <input
                type="time"
                value={t.endsAt ?? ""}
                onChange={e => {
                  const n = { ...t };
                  if (e.target.value) n.endsAt = e.target.value;
                  else delete n.endsAt;
                  setDraft(n);
                }}
              />
            </Field>
          </>
        )}
        {error}
      </form>
    </Dialog>
  );
}
function ImpactEditor({
  workspace,
  space,
  category,
  item,
  busy,
  error,
  onClose,
  onConfirm,
}: {
  workspace: Workspace;
  space: SpaceDocument;
  category: CatalogKey;
  item: CatalogItem;
  busy: boolean;
  error: React.ReactNode;
  onClose: () => void;
  onConfirm: (p: CatalogPreview) => Promise<void>;
}) {
  const [action, setAction] = useState<CatalogAction>("merge"),
    [target, setTarget] = useState(""),
    [confirmed, setConfirmed] = useState(false),
    [resolve, setResolve] = useState(false),
    [preview, setPreview] = useState<CatalogPreview | null>(null);
  const change = () => setPreview(null);
  const plan = {
    key: category,
    source: item.id,
    action,
    target: target || undefined,
    confirmIdentity: confirmed,
    resolveRuleConflicts: resolve,
  };
  const valid = preview && preview.revision === workspace.revision && !preview.error;
  return (
    <Dialog
      title={`Administrar relaciones · ${item.name}`}
      busy={busy}
      onClose={onClose}
      footer={
        <>
          {!preview || preview.revision !== workspace.revision ? (
            <Button variant="primary" onClick={() => setPreview(previewCatalog(workspace, plan))}>
              Revisar impacto
            </Button>
          ) : (
            <Button
              variant={action === "delete" ? "danger" : "primary"}
              disabled={busy || !valid}
              onClick={() => {
                if (preview) void onConfirm(preview);
              }}
            >
              Confirmar operación
            </Button>
          )}
        </>
      }
    >
      <p>Elige qué quieres hacer; primero se calcula el impacto, sin guardar cambios.</p>
      <Field label="Operación">
        <select
          value={action}
          onChange={e => {
            setAction(e.target.value as CatalogAction);
            change();
          }}
        >
          <option value="merge">Fusionar duplicados (misma entidad real)</option>
          {["resources", "environments", "slots"].includes(category) && (
            <option value="transfer">Transferir solo uso futuro</option>
          )}
          <option value="retire">Retirar de nuevas selecciones</option>
          <option value="delete">Eliminar y resolver referencias vivas</option>
        </select>
      </Field>
      {(action === "merge" || action === "transfer") && (
        <Field label="Destino">
          <select
            value={target}
            onChange={e => {
              setTarget(e.target.value);
              change();
            }}
          >
            <option value="">Seleccionar destino</option>
            {(space.catalogs[category] as CatalogItem[])
              .filter(x => x.id !== item.id && !x.retired)
              .map(x => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
          </select>
        </Field>
      )}
      {action === "merge" && (
        <>
          <Check
            label="Confirmo que representan la misma entidad real"
            checked={confirmed}
            onChange={v => {
              setConfirmed(v);
              change();
            }}
          />
          <Check
            label="Si chocan reglas, conservar la denegación"
            checked={resolve}
            onChange={v => {
              setResolve(v);
              change();
            }}
          />
        </>
      )}
      {preview && (
        <>
          <div className="inset">
            <h3>{preview.affected} referencias</h3>
            {Object.entries(preview.counts).map(([k, v]) => (
              <details key={k}>
                <summary>
                  {categoryNames[k as keyof typeof categoryNames]}: {v}
                </summary>
                {preview.examples[k as keyof typeof categoryNames].map((l, i) => (
                  <p key={i}>{l}</p>
                ))}
              </details>
            ))}
            <strong>
              {preview.changed} cambios · {preview.preserved} conservadas
            </strong>
          </div>
          {preview.warnings.slice(0, 3).map((m, i) => (
            <p key={i}>{m}</p>
          ))}
          {preview.warnings.length > 3 && (
            <details>
              <summary>Ver {preview.warnings.length - 3} avisos adicionales</summary>
              {preview.warnings.slice(3).map((m, i) => (
                <p key={i}>{m}</p>
              ))}
            </details>
          )}
          {preview.error && (
            <p className="notice notice--error" role="alert">
              {preview.error}
            </p>
          )}
          {preview.revision !== workspace.revision && (
            <p role="alert">Los datos cambiaron. Recalcula el impacto.</p>
          )}
        </>
      )}
      {error}
    </Dialog>
  );
}
