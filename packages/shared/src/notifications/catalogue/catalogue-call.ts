import { ATTEND_ENTRIES } from './catalogue.attend';
import type { NotificationEntry } from './catalogue.types';

/** The ring to join reaches the same two sides as the attendance ring (docs/79 §5). */
const [ATTEND_RING] = ATTEND_ENTRIES;

/** docs/79: the ring to join (bell + the visible fallback push) and its missed notice. */
export const CALL_ENTRIES = [
  { ...ATTEND_RING, key: 'lesson_call', pushKind: 'lesson_call' },
  { ...ATTEND_RING, key: 'lesson_call_missed', pushKind: 'lesson_call_missed' },
] as const satisfies readonly NotificationEntry[];
