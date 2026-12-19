import type { NotificationEntry } from './catalogue.types';

// docs/76 §6: the ask «will you attend?» and the short rings before a lesson, to each side that has
// not answered. The bell row is also the dedup record, so all keep the bell beside the push.
// docs/76 §9: the ring from inside the lesson, to the family or the teacher, in the lesson's time.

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
  { ...ATTEND, key: 'lesson_ring_call', pushKind: 'lesson_ring_call' },
] as const satisfies readonly NotificationEntry[];
