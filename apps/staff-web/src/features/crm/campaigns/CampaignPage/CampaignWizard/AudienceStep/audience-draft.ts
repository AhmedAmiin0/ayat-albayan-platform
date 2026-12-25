import type { BroadcastAudience } from '@ab/shared';

import type { Source, SourceKind } from './audience-draft.types';

const NO_TICKS = { families: false, never_wrote: false };

const EMPTY_FILTER: Source = {
  kind: 'filter',
  contact_view: 'all',
  tags_any: [],
  tags_all: [],
  tags_none: [],
  field: null,
  stages: [],
};

/** The draft's source, a blank group pick when it has none yet. */
export const sourceOf = (a: BroadcastAudience | null): Source | { kind: 'group'; group: null } =>
  a?.source ?? { kind: 'group', group: null };

/** A new source of that kind, keeping the ticks; a group or a view waits for its pick. */
export function withSource(
  a: BroadcastAudience | null,
  kind: SourceKind,
): BroadcastAudience | null {
  const include = a?.include ?? NO_TICKS;
  if (kind === 'filter') return { include, source: EMPTY_FILTER };
  return a?.source.kind === kind ? a : null;
}

export const toggled = (ids: readonly string[], id: string): string[] =>
  ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];
