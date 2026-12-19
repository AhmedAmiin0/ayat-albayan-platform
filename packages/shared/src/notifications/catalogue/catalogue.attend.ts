import type { NotificationEntry } from './catalogue.types';

// docs/76 §6: the ask «will you attend?» and the short rings before a lesson, to each side that has
// not answered. The bell row is also the dedup record, so both keep the bell beside the push.

const ATTEND = {
  audience: 'guardian',
  alsoTo: ['teacher'],
  channels: ['bell', 'push'],
  templates: [],
  automatic: false,
  manual: false,
  essential: false,
  locked: false,
  defaults: { enabled: true },
} as const;

export const ATTEND_ENTRIES = [
  { ...ATTEND, key: 'lesson_attend_ask', pushKind: 'lesson_attend_ask' },
  { ...ATTEND, key: 'lesson_attend_ring', pushKind: 'lesson_attend_ring' },
] as const satisfies readonly NotificationEntry[];

