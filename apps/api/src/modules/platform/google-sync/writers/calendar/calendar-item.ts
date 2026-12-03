import type { EventCopy } from './event-format';
import { eventWanted } from './event-format';
import type { LessonSource } from '@/modules/platform/google-sync/sync/google-sync.source.repo';
import type { ItemResult, SyncItem } from '@/modules/platform/google-sync/sync/google-items.types';
import { synced } from '@/modules/platform/google-sync/sync/write-context';

export const copyOf = (item: SyncItem): EventCopy => (item.kind === 'main_event' ? 'main' : 'teacher');
export const isWanted = (src: LessonSource | null): src is LessonSource =>
  src !== null && src.managed && eventWanted(src.lesson.status);
export const isImported = (src: LessonSource | null): boolean => src !== null && !src.managed;
/** The recorded event to update in place; `null` = none yet, or it sits on another calendar. */
export const keptEventId = (item: SyncItem, calendarId: string): string | null =>
  item.google_parent_id === calendarId ? item.google_id : null;

/** Our recorded event is gone or was never made: nothing left on Google. */
export const CLEARED: ItemResult = synced({ googleId: null, parentId: null, hash: null });
/** The recorded event lost our tag: someone else's now, never touched. */
export const notOurs = (item: SyncItem): ItemResult => ({
  state: 'failed',
  error: 'not_platform_event',
  attempts: item.attempts,
});
