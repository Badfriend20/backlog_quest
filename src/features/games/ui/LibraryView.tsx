import { useSessionViewState } from "../../../shared/ui";
import { useMemo, useState } from "react";
import type { ActivityBulkPatch } from "../../../shared/kernel/activityTools";
import { BulkActivityActions } from "./BulkActivityActions";
import type { QuestData } from "../../../shared/kernel/quest";
import {
  Button,
  CardOpenButton,
  CardTopline,
  CheckRow,
  ChipList,
  Eyebrow,
  LibraryCard,
  LibraryGrid,
  PrioritySelectChip,
  ResponsiveFilters,
  SegmentedControl,
  Icon,
  ProgressRow,
  SectionHeading,
  Stack,
  StatusChip,
} from "../../../shared/ui";
import {
  copyDeviceIds,
  compatibleResourceIds,
  resolveCopyPlatform,
  gameSearchText,
  normalize,
  statusClass,
} from "../../../shared/kernel/questSelectors";
import { sortLibraryGames, type LibrarySort } from "../domain/librarySort";
import { GamesScope } from "./GamesStyles";
import { activityStatusLabel, capitalizeTerm, useVocabulary } from "../../../shared/vocabulary";

export function LibraryView({
  data,
  onSelectGame,
  onCreateGame,
  onActivate,
  onChangePriority,
  onBulkEdit,
}: {
  data: QuestData;
  onSelectGame: (id: string) => void;
  onCreateGame: () => void;
  onActivate: (id: string) => void;
  onChangePriority: (id: string, priority: string) => void;
  onBulkEdit?: (ids:string[],patch:ActivityBulkPatch)=>void;
}) {
  const terms = useVocabulary();
  const [favoriteOnly,setFavoriteOnly]=useSessionViewState("library:favorite",false);
  const [showArchived,setShowArchived]=useSessionViewState("library:archived",false);
  const [selection,setSelection]=useState<string[]|null>(null);
  const [query, setQuery] = useSessionViewState("library:query", "");
  const [status, setStatus] = useSessionViewState("library:status", "Todos");
  const [priority, setPriority] = useSessionViewState("library:priority", "Todas");
  const [device, setDevice] = useSessionViewState("library:device", "Todos");
  const [channel, setChannel] = useSessionViewState("library:channel", "Todos");
  const [layout, setLayout] = useSessionViewState<"grid" | "list">("library:layout", "grid");
  const [order, setOrder] = useSessionViewState<LibrarySort>("library:order", "unfinished-title");
  const [showPrivate, setShowPrivate] = useSessionViewState(
    "library:showPrivate",
    !data.preferences.hidePrivateByDefault
  );
  const statuses = useMemo(
    () => [...new Set(data.games.map(game => game.status))].sort(),
    [data.games]
  );
  const devices = useMemo(
    () =>
      data.platforms
        .filter(platform =>
          compatibleResourceIds(data, channel === "Todos" ? undefined : channel).includes(
            platform.id
          )
        )
        .sort((a, b) => a.name.localeCompare(b.name, "es")),
    [data, channel]
  );
  const normalizedQuery = normalize(query);
  const filtered = useMemo(
    () =>
      sortLibraryGames(
        data.games
          .filter(game => showPrivate || !game.private)
          .filter(game=>showArchived||!game.archived)
          .filter(game=>!favoriteOnly||game.favorite)
          .filter(game => !normalizedQuery || gameSearchText(game).includes(normalizedQuery))
          .filter(game => status === "Todos" || game.status === status)
          .filter(game => priority === "Todas" || game.priority === priority)
          .filter(
            game =>
              (device === "Todos" && channel === "Todos") ||
              game.copies.some(
                copy =>
                  (channel === "Todos" ||
                    resolveCopyPlatform(data.catalogs.platforms, copy.platformId, copy.library)
                      ?.id === channel) &&
                  (device === "Todos" || copyDeviceIds(data, copy).includes(device))
              )
          ),
        order
      ),
    [data, channel, device, normalizedQuery, order, priority, showPrivate, status,showArchived,favoriteOnly]
  );
  const activeFilters = [
    status !== "Todos",
    priority !== "Todas",
    device !== "Todos",
    channel !== "Todos",
    Boolean(query),
    favoriteOnly,
    showArchived,
  ].filter(Boolean).length;
  function clearFilters() {
    setQuery("");
    setStatus("Todos");
    setPriority("Todas");
    setDevice("Todos");
    setChannel("Todos");
    setFavoriteOnly(false);
    setShowArchived(false);
  }
  return (
    <GamesScope>
      <Stack>
        <ResponsiveFilters
          count={activeFilters}
          onClear={clearFilters}
          search={
            <label className="search-field">
              <span>Buscar</span>
              <input
                value={query}
                onChange={event => setQuery(event.target.value)}
                placeholder={`${capitalizeTerm(terms.activity)}, ${terms.content}, ${terms.resource}…`}
              />
            </label>
          }
        >
          <section className="filter-panel">
            <label>
              <span>Estado</span>
              <select value={status} onChange={event => setStatus(event.target.value)}>
                <option>Todos</option>
                {statuses.map(item => (
                  <option key={item} value={item}>
                    {activityStatusLabel(item, terms)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>Prioridad</span>
              <select value={priority} onChange={event => setPriority(event.target.value)}>
                <option>Todas</option>
                {data.catalogs.priorities.map(item => (
                  <option key={item.id} value={item.label}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>{capitalizeTerm(terms.channel)}</span>
              <select
                value={channel}
                onChange={event => {
                  setChannel(event.target.value);
                  setDevice("Todos");
                }}
              >
                <option value="Todos">Todos</option>
                {data.catalogs.platforms
                  .filter(item => item.active)
                  .map(item => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              <span>{capitalizeTerm(terms.resource)}</span>
              <select value={device} onChange={event => setDevice(event.target.value)}>
                <option>Todos</option>
                {devices.map(item => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>Orden de {capitalizeTerm(terms.collection)}</span>
              <select value={order} onChange={event => setOrder(event.target.value as LibrarySort)}>
                <option value="unfinished-title">Pendientes primero · A–Z</option>
                <option value="title">Alfabético · A–Z</option>
                <option value="priority">Prioridad</option>
                <option value="recent">Actividad reciente</option>
              </select>
            </label>
            <CheckRow><input type="checkbox" checked={favoriteOnly} onChange={e=>setFavoriteOnly(e.target.checked)}/><span>Solo favoritos</span></CheckRow>
            <CheckRow><input type="checkbox" checked={showArchived} onChange={e=>setShowArchived(e.target.checked)}/><span>Incluir archivados</span></CheckRow>
            <CheckRow>
              <input
                type="checkbox"
                checked={showPrivate}
                onChange={event => setShowPrivate(event.target.checked)}
              />
              <span>Mostrar privados</span>
            </CheckRow>
          </section>
        </ResponsiveFilters>
        <div className="library-tools">
          <SegmentedControl<"grid" | "list">
            label="Distribución de colección"
            value={layout}
            options={[
              { value: "grid", label: "Cuadrícula" },
              { value: "list", label: "Lista" },
            ]}
            onChange={setLayout}
          />
        </div>
        <SectionHeading>
          <div>
            <Eyebrow>CATÁLOGO</Eyebrow>
            <h2>{filtered.length} resultados</h2>
          </div>
          <Button variant="primary" onClick={onCreateGame}>
            + Agregar {terms.activity}
          </Button>
        </SectionHeading>
        {onBulkEdit&&<BulkActivityActions data={data} visibleIds={filtered.map(g=>g.id)} selection={selection} setSelection={setSelection} onApply={onBulkEdit}/>}
        {!filtered.length && (
          <output>No hay resultados. Prueba otros filtros o agrega una actividad.</output>
        )}
        <LibraryGrid className={layout === "list" ? "library-list-mode" : undefined}>
          {filtered.map(game => {
            const active = data.missions.some(
              mission => mission.gameId === game.id && mission.status === "active"
            );
            return (
              <LibraryCard key={game.id}>
                {selection!==null&&<CheckRow><input type="checkbox" checked={selection.includes(game.id)} onChange={e=>setSelection(current=>e.target.checked?[...(current??[]),game.id]:(current??[]).filter(id=>id!==game.id))}/><span>Seleccionar {game.title}</span></CheckRow>}
                {game.cover&&<img src={game.cover} alt="" loading="lazy" style={{width:"100%",height:120,objectFit:"cover",borderRadius:8}}/>}
                <CardTopline>
                  <StatusChip tone={statusClass(game.status)}>
                    {activityStatusLabel(game.status, terms)}
                  </StatusChip>
                  <PrioritySelectChip
                    value={game.priority}
                    options={data.catalogs.priorities}
                    onChange={nextPriority => onChangePriority(game.id, nextPriority)}
                  />
                </CardTopline>
                <CardOpenButton
                  type="button"
                  aria-label={`Abrir ${game.title}`}
                  onClick={() => onSelectGame(game.id)}
                >
                  <h3>
                    {game.favorite?"★ ":""}{game.archived?"[Archivado] ":""}{game.private && <Icon name="lock" size={16} />} {game.title}
                  </h3>
                  <p>
                    {game.progress.chapter
                      ? `Punto actual: ${game.progress.chapter}`
                      : game.notes || "Sin notas."}
                  </p>
                  <ProgressRow>
                    <span>{game.progress.completions} terminaciones</span>
                    <span>
                      {game.progress.replays} {terms.repetitions}
                    </span>
                  </ProgressRow>
                  <ChipList>
                    {game.copies.slice(0, 3).map(copy => (
                      <span key={copy.id}>{copy.library}</span>
                    ))}
                    {game.copies.length > 3 && <span>+{game.copies.length - 3}</span>}
                  </ChipList>
                </CardOpenButton>
                {!active && !game.archived && (
                  <Button size="compact" fullWidth onClick={() => onActivate(game.id)}>
                    Activar misión
                  </Button>
                )}
              </LibraryCard>
            );
          })}
        </LibraryGrid>
      </Stack>
    </GamesScope>
  );
}
