import type { RouteSpec } from '@ab/core';

/** A route group as `METHOD /path right|right`, `-` = any signed-in person. */
export const routeLines = (routes: Readonly<Record<string, RouteSpec>>): string[] =>
  Object.values(routes).map(
    ({ method, path, permissions }) => `${method} ${path} ${(permissions ?? ['-']).join('|')}`,
  );
