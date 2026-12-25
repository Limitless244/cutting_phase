import { useEffect, useState } from "react";

export interface AppRoute {
  pathname: string;
  search: string;
  params: URLSearchParams;
}

const ROUTE_CHANGE_EVENT = "app:routechange";

function getCurrentRoute(): AppRoute {
  const pathname = window.location.pathname.replace(/\/+$/, "") || "/";
  const search = window.location.search;
  return {
    pathname,
    search,
    params: new URLSearchParams(search),
  };
}

export function navigate(to: string, options?: { replace?: boolean }): void {
  const targetUrl = new URL(to, window.location.origin);
  const fullPath = `${targetUrl.pathname}${targetUrl.search}${targetUrl.hash}`;
  const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (fullPath === current) return;

  if (options?.replace) {
    window.history.replaceState({}, "", fullPath);
  } else {
    window.history.pushState({}, "", fullPath);
  }
  window.dispatchEvent(new Event(ROUTE_CHANGE_EVENT));
  window.scrollTo({ top: 0, behavior: "auto" });
}

export function useAppRoute(): AppRoute {
  const [route, setRoute] = useState<AppRoute>(() => getCurrentRoute());

  useEffect(() => {
    const sync = () => setRoute(getCurrentRoute());
    window.addEventListener("popstate", sync);
    window.addEventListener(ROUTE_CHANGE_EVENT, sync);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener(ROUTE_CHANGE_EVENT, sync);
    };
  }, []);

  return route;
}
