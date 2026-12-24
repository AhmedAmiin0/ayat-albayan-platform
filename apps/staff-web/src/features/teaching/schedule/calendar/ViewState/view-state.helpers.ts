import { t } from '@ab/web-kit';
import type { BlankKind, ViewStateProps } from './ViewState.types';

/** A paused read is offline (TanStack waits for the network); a kept period is updating. */
export function quietNote(q: ViewStateProps['query']): string {
  const notes: [boolean, string][] = [
    [q.fetchStatus === 'paused', t.scheduleViews.offline],
    [q.isPlaceholderData, t.scheduleViews.updating],
  ];
  return notes.find(([on]) => on)?.[1] ?? '';
}

/** With no data: the failed read, then a read paused for the network, then the first load. */
export function blankKind(q: ViewStateProps['query']): BlankKind | null {
  if (q.data !== undefined) return null;
  const kinds: [boolean, BlankKind][] = [
    [q.isError, 'error'],
    [q.fetchStatus === 'paused', 'offline'],
    [true, 'loading'],
  ];
  return kinds.find(([on]) => on)?.[1] ?? null;
}
