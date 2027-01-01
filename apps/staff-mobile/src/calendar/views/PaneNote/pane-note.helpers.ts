import { t } from '@ab/mobile-kit';
import type { PaneRead } from './PaneNote.types';

const NOTES: readonly (readonly [() => string, (read: PaneRead) => boolean])[] = [
  [() => t.scheduleViews.offline, (r) => r.fetchStatus === 'paused' && r.data !== undefined],
  [() => t.scheduleViews.updating, (r) => r.isPlaceholderData],
];

/** Offline with a saved period, or the last period shown while the next one loads; else none. */
export const paneNote = (read: PaneRead): string | null =>
  NOTES.find(([, holds]) => holds(read))?.[0]() ?? null;
