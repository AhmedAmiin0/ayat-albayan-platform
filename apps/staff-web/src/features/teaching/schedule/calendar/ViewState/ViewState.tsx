import { cn } from '@ab/web-kit';
import { BLANK } from './view-state.blank';
import { blankKind, quietNote } from './view-state.helpers';
import type { ViewStateProps } from './ViewState.types';

/**
 * Data first (docs/48): the error only with nothing to draw, an offline note when the first read
 * waits for the network, a skeleton on the first load, then the view; the last period stays
 * dimmed under a quiet «updating» while the next one loads.
 */
export function ViewState({ query, error, children }: ViewStateProps) {
  const busy = query.isPlaceholderData;
  const blank = blankKind(query);
  if (blank !== null) return BLANK[blank](error);
  return (
    <div aria-busy={busy || undefined}>
      <p aria-live="polite" className="min-h-5 text-xs text-ink-3">
        {quietNote(query)}
      </p>
      <div className={cn(busy && 'opacity-60')}>{children}</div>
    </div>
  );
}
