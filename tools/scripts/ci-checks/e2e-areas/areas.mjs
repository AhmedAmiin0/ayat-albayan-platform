// e2e/areas.json: which page routes and API modules each e2e spec drives (the PR spec selection).
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export const AREAS_FILE = 'e2e/areas.json';
export const SPEC_DIR = 'e2e/tests/';

/**
 * Spec files under e2e/tests/, relative to it, sub-folders included (`messaging/inbox.spec.ts`,
 * D8).
 */
export function listSpecs(root) {
  return readdirSync(join(root, SPEC_DIR), { recursive: true, encoding: 'utf8' })
    .map((f) => f.split('\\').join('/'))
    .filter((f) => f.endsWith('.spec.ts'))
    .sort();
}

/** The map, checked: every area has paths and specs, every list holds strings. Throws otherwise. */
export function loadAreas(root) {
  const map = JSON.parse(readFileSync(join(root, AREAS_FILE), 'utf8'));
  return checkAreas(map);
}

const isStringList = (v) => Array.isArray(v) && v.every((s) => typeof s === 'string');
const isFilledList = (v) => isStringList(v) && v.length > 0 && v.every(Boolean);
const lacksLists = ([, a]) => !isFilledList(a?.paths) || !isFilledList(a?.specs);

export function checkAreas(map) {
  const areas = Object.entries(map?.areas ?? {});
  if (!areas.length) throw new Error(`${AREAS_FILE}: no areas`);
  const [name] = areas.find(lacksLists) ?? [];
  if (name !== undefined) throw new Error(`${AREAS_FILE}: area «${name}» needs paths and specs`);
  if (!isStringList(map.developOnly))
    throw new Error(`${AREAS_FILE}: developOnly must be a list of spec files`);
  return map;
}

/** A path entry matches a file: «dir/» = everything under it, else the exact file. */
export const pathMatches = (entry, file) =>
  entry.endsWith('/') ? file.startsWith(entry) : file === entry;

/** Names of the areas that list `file`. */
export const areasOf = (map, file) =>
  Object.entries(map.areas)
    .filter(([, a]) => a.paths.some((p) => pathMatches(p, file)))
    .map(([name]) => name);

/**
 * The page routes a layout route renders through its <Outlet/>: `x/route.tsx` and `x.tsx` hold
 * every route under `x/`, and `x.tsx` also the flat children `x.y.tsx` beside it.
 */
export function childRoutes(route, files) {
  const dir = route.endsWith('/route.tsx')
    ? route.slice(0, -'/route.tsx'.length)
    : route.replace(/\.tsx$/, '');
  return files.filter(
    (f) =>
      f !== route && f.endsWith('.tsx') && (f.startsWith(`${dir}/`) || f.startsWith(`${dir}.`)),
  );
}
