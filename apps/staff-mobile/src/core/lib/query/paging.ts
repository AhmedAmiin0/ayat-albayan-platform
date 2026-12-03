import type { WithId } from '@ab/client-core';

/** Fields to overwrite on the row with this id, e.g. { id, status: 'contacted' }. */
export type Patch = WithId & Record<string, unknown>;

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null;
}

function patchOne(item: unknown, patch: Patch): unknown {
  return isObject(item) && item.id === patch.id ? { ...item, ...patch } : item;
}

function patchItems(page: unknown, patch: Patch): unknown {
  if (!isObject(page) || !Array.isArray(page.items)) return page;
  return { ...page, items: page.items.map((i: unknown) => patchOne(i, patch)) };
}

/** The lists a cached object can hold, first match wins; each entry is patched with its function. */
const NESTED: readonly (readonly [string, (item: unknown, patch: Patch) => unknown])[] = [
  ['pages', patchItems],
  ['items', patchOne],
  ['lessons', patchOne],
];

function patchNested(data: Record<string, unknown>, patch: Patch): unknown {
  for (const [key, each] of NESTED) {
    const list = data[key];
    if (Array.isArray(list)) return { ...data, [key]: list.map((i: unknown) => each(i, patch)) };
  }
  return patchOne(data, patch);
}

/**
 * Applies `patch` to the row with the same id in any cached shape: an infinite list
 * ({ pages: Page[] }), one Page ({ items }), a plain array (GET /lessons/day), the schedule
 * overview ({ teachers, lessons }: its lessons), or a single detail object. Anything else is
 * returned as is.
 */
export function patchCached(data: unknown, patch: Patch): unknown {
  if (Array.isArray(data)) return data.map((i: unknown) => patchOne(i, patch));
  return isObject(data) ? patchNested(data, patch) : data;
}
