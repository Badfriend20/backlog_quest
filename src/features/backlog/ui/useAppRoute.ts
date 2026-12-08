import { useEffect, useRef, useState } from "react";
import type { AppView } from "../../../shared/kernel/quest";

type AppRoute = { view: AppView; gameId: string | null };
const ROUTE_KEY = "backlogQuestRoute";
const views: AppView[] = [
  "dashboard",
  "queue",
  "library",
  "schedule",
  "history",
  "platforms",
  "settings",
];

function readRoute(fallback: AppView): AppRoute {
  const route = window.history.state?.[ROUTE_KEY] as AppRoute | undefined;
  return route && views.includes(route.view) ? route : { view: fallback, gameId: null };
}

export function useAppRoute(initialView: AppView) {
  const scroll = useRef(0);
  const currentRoute = useRef<AppRoute>({ view: initialView, gameId: null });
  const [route, setRoute] = useState<AppRoute>(() => ({ view: initialView, gameId: null }));
  useEffect(() => {
    window.history.replaceState(
      { ...window.history.state, [ROUTE_KEY]: { view: initialView, gameId: null } },
      ""
    );
    function onPop() {
      const next = readRoute(initialView);
      const previous = currentRoute.current;
      if (next.view === previous.view && next.gameId === previous.gameId) return;
      currentRoute.current = next;
      setRoute(next);
      if (!next.gameId && previous.gameId)
        window.requestAnimationFrame(() => window.scrollTo(0, scroll.current));
    }
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [initialView]);
  function navigate(next: AppRoute) {
    if (next.view === route.view && next.gameId === route.gameId) return;
    if (next.gameId && !route.gameId) scroll.current = window.scrollY;
    window.history.pushState({ [ROUTE_KEY]: next }, "");
    currentRoute.current = next;
    setRoute(next);
    window.scrollTo(0, 0);
  }
  return {
    route,
    setView: (view: AppView) => navigate({ view, gameId: null }),
    openDetail: (gameId: string) => navigate({ view: route.view, gameId }),
    closeDetail: () => window.history.back(),
  };
}
