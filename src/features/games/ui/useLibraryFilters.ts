import { useMemo } from "react";
import { useSessionViewState } from "../../../shared/ui";
import type { QuestData, SmartCollectionFilters } from "../../../shared/kernel/quest";
import {
  copyDeviceIds,
  compatibleResourceIds,
  resolveCopyPlatform,
  gameSearchText,
  normalize,
} from "../../../shared/kernel/questSelectors";
import { sortLibraryGames, type LibrarySort } from "../domain/librarySort";
export function useLibraryFilters(data: QuestData) {
  const [favoriteOnly, setFavoriteOnly] = useSessionViewState("library:favorite", false);
  const [showArchived, setShowArchived] = useSessionViewState("library:archived", false);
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
  const [tag, setTag] = useSessionViewState("library:tag", "");
  const [content, setContent] = useSessionViewState("library:content", "");
  const statuses = useMemo(
    () =>
      [
        ...new Set(
          data.games.filter(game => showPrivate || !game.private).map(game => game.status)
        ),
      ].sort(),
    [data.games, showPrivate]
  );
  const devices = useMemo(
    () =>
      data.platforms
        .filter(
          platform =>
            platform.id === device ||
            compatibleResourceIds(data, channel === "Todos" ? undefined : channel).includes(
              platform.id
            )
        )
        .sort((a, b) => a.name.localeCompare(b.name, "es")),
    [data, channel, device]
  );
  const normalizedQuery = normalize(query);
  const filtered = useMemo(
    () =>
      sortLibraryGames(
        data.games
          .filter(game => showPrivate || !game.private)
          .filter(game => showArchived || !game.archived)
          .filter(game => !favoriteOnly || game.favorite)
          .filter(game => !tag || game.tags.includes(tag))
          .filter(
            game =>
              !content ||
              game.contents.some(item => normalize(item.title).includes(normalize(content)))
          )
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
    [
      data,
      channel,
      device,
      normalizedQuery,
      order,
      priority,
      showPrivate,
      status,
      showArchived,
      favoriteOnly,
      tag,
      content,
    ]
  );
  const activeFilters = [
    status !== "Todos",
    priority !== "Todas",
    device !== "Todos",
    channel !== "Todos",
    Boolean(query),
    favoriteOnly,
    showArchived,
    Boolean(tag),
    Boolean(content),
    showPrivate === data.preferences.hidePrivateByDefault,
  ].filter(Boolean).length;
  const snapshot: SmartCollectionFilters = {
    query,
    status,
    priority,
    device,
    channel,
    favoriteOnly,
    showArchived,
    showPrivate,
    tag,
    content,
    order,
  };
  function applyFilters(value: SmartCollectionFilters) {
    setQuery(value.query);
    setStatus(value.status);
    setPriority(value.priority);
    setDevice(value.device);
    setChannel(value.channel);
    setFavoriteOnly(value.favoriteOnly);
    setShowArchived(value.showArchived);
    setShowPrivate(value.showPrivate);
    setTag(value.tag);
    setContent(value.content);
    setOrder(value.order);
  }
  function clearFilters() {
    setQuery("");
    setStatus("Todos");
    setPriority("Todas");
    setDevice("Todos");
    setChannel("Todos");
    setFavoriteOnly(false);
    setShowArchived(false);
    setTag("");
    setContent("");
    setShowPrivate(!data.preferences.hidePrivateByDefault);
  }

  return {
    snapshot,
    applyFilters,
    favoriteOnly,
    setFavoriteOnly,
    showArchived,
    setShowArchived,
    query,
    setQuery,
    status,
    setStatus,
    priority,
    setPriority,
    device,
    setDevice,
    channel,
    setChannel,
    layout,
    setLayout,
    order,
    setOrder,
    showPrivate,
    setShowPrivate,
    statuses,
    devices,
    filtered,
    activeFilters,
    clearFilters,
    tag,
    setTag,
    content,
    setContent,
  };
}
export type LibraryFilters = ReturnType<typeof useLibraryFilters>;
