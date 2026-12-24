import { t } from '@ab/web-kit';
import type { ViewStateProps } from './ViewState.types';

/** A paused read is offline (TanStack waits for the network); a kept period is updating. */
export function quietNote(q: ViewStateProps['query']): string {
  const notes: [boolean, string][] = [
    [q.fetchStatus === 'paused', t.scheduleViews.offline],
    [q.isPlaceholderData, t.scheduleViews.updating],
  ];
  return notes.find(([on]) => on)?.[1] ?? '';
}
