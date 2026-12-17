import type { Props } from './Item.types';

/** One item: the name and its line at the start, its button at the end (wraps on a phone). */
export function Item({ title, line, action }: Props) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <div className="grid min-w-0 gap-0.5">
        <p className="text-sm font-semibold text-ink">{title}</p>
        {line && <p className="text-xs text-ink-3">{line}</p>}
      </div>
      {action}
    </div>
  );
}
