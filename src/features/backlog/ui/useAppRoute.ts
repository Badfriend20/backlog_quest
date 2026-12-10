import { useEffect, useRef, useState } from "react";
import type { AppView } from "../../../shared/kernel/quest";
type AppRoute = { view: AppView; gameId: string | null; settingsSection?: string };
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
function readRoute(fallback: AppView, workspaceId: string): AppRoute {
  const route =
    typeof window !== "undefined"
      ? (window.history.state?.[ROUTE_KEY] as (AppRoute & { workspaceId?: string }) | undefined)
      : undefined;
  return route && (route.workspaceId ?? "default") === workspaceId && views.includes(route.view)
    ? {
        view: route.view,
        gameId: typeof route.gameId === "string" ? route.gameId : null,
        settingsSection:
          route.view === "settings" && typeof route.settingsSection === "string"
            ? route.settingsSection
            : undefined,
      }
    : { view: fallback, gameId: null };
}
function key(route: AppRoute) {
  return `${route.view}:${route.gameId ?? ""}:${route.settingsSection ?? ""}`;
}
export function useAppRoute(initialView: AppView, workspaceId = "default") {
  const [route, setRoute] = useState<AppRoute>(() => readRoute(initialView, workspaceId));
  const currentRoute = useRef(route);
  const scroll = useRef(new Map<string, number>());
  useEffect(() => {
    const old = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";
    window.history.replaceState(
      { ...window.history.state, [ROUTE_KEY]: { ...currentRoute.current, workspaceId } },
      ""
    );
    function remember() {
      scroll.current.set(key(currentRoute.current), window.scrollY);
    }
    function onPop() {
      const next = readRoute(initialView, workspaceId);
      if (key(next) === key(currentRoute.current)) return;
      remember();
      currentRoute.current = next;
      setRoute(next);
      window.requestAnimationFrame(() => window.scrollTo(0, scroll.current.get(key(next)) ?? 0));
    }
    window.addEventListener("scroll", remember, { passive: true });
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("scroll", remember);
      window.removeEventListener("popstate", onPop);
      window.history.scrollRestoration = old;
    };
  }, [initialView, workspaceId]);
  function navigate(next: AppRoute) {
    if (key(next) === key(currentRoute.current)) return;
    scroll.current.set(key(currentRoute.current), window.scrollY);
    window.history.pushState({ [ROUTE_KEY]: { ...next, workspaceId } }, "");
    currentRoute.current = next;
    setRoute(next);
    window.requestAnimationFrame(() => window.scrollTo(0, scroll.current.get(key(next)) ?? 0));
  }
  return {
    route,
    setView: (view: AppView) => navigate({ view, gameId: null }),
    openDetail: (gameId: string) => navigate({ ...route, gameId }),
    closeDetail: () => window.history.back(),
    settingsNavigation: {
      settingsSection: route.settingsSection,
      onOpenSettingsSection: (settingsSection: string) =>
        navigate({ view: "settings", gameId: null, settingsSection }),
      onCloseSettingsSection: () => window.history.back(),
    },
  };
}
