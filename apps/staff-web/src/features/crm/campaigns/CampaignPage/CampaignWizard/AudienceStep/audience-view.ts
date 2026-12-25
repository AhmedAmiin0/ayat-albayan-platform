import { t } from '@ab/web-kit';
import type { Source } from './audience-draft.types';

type Shown = Source | { kind: 'group'; group: null };

/** Each source's own choices; the others read as nothing picked. */
export const picksOf = (s: Shown) => ({
  group: s.kind === 'group' ? s.group : null,
  anyOf: s.kind === 'filter' ? s.tags_any : [],
  noneOf: s.kind === 'filter' ? s.tags_none : [],
  view: s.kind === 'view' ? s.view_id : null,
});

/** The picked-people line for a draft made from picked people. */
export const pickedText = (s: Shown): string | null =>
  s.kind === 'people'
    ? t.crm.campaigns.audience.picked.replace('{n}', String(s.contact_ids.length))
    : null;

/** A list read's items, none before it answers. */
export const itemsOf = <T>(data: { items: T[] } | undefined): T[] => data?.items ?? [];
