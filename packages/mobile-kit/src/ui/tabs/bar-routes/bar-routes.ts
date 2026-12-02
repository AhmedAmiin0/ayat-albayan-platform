import type { BarInput, BarRoute, BarRoutes } from './bar-routes.types';

/**
 * The bar draws the tabs that stand alone; a route declared with `under` is a screen of the
 * navigator (reachable, never drawn) that keeps its owner tab lit. The pill is sized and placed
 * from this list, not from every route of the navigator.
 */
export function barRoutes<R extends BarRoute>({ routes, index, tabs }: BarInput<R>): BarRoutes<R> {
  const standalone = new Set(tabs.filter((tab) => !tab.under).map((tab) => tab.name));
  const shown = routes.filter((route) => standalone.has(route.name));
  const focused = routes[index]?.name;
  const owner = tabs.find((tab) => tab.name === focused)?.under ?? focused;
  return { routes: shown, index: Math.max(0, shown.findIndex((route) => route.name === owner)) };
}
