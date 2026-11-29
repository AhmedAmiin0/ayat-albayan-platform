import { cn, Icon } from '@ab/web-kit';
import { SORT_HINT, SORT_ICON, sortNow } from './head-label';
import type { HeadLabelProps } from './HeadLabel.types';

/** A sortable column's header is a button (header text + arrow) that cycles its sort. */
export function HeadLabel({ label, state }: HeadLabelProps) {
  const now = sortNow(state);
  if (!state) return label;
  return (
    <button
      type="button"
      onClick={state.toggle}
      title={SORT_HINT[now]}
      className="-mx-1 inline-flex items-center gap-1 rounded-sm px-1 hover:text-ink focus-visible:outline-2 focus-visible:outline-ring"
    >
      {label}
      <Icon name={SORT_ICON[now]} className={cn('size-3.5', now === 'none' && 'opacity-50')} />
    </button>
  );
}
