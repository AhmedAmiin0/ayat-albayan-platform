import { cn } from '@ab/web-kit/lib/utils';
import type { SegmentedControlProps } from './SegmentedControl.types';
import { isShortened, SEGMENT, TRACK } from './segmented-control.helpers';
import { SegmentBody } from './SegmentBody';

/** Pressed-button group on a sunk track (docs/07 seg). */
export function SegmentedControl<V extends string>({
  label,
  options,
  value,
  onChange,
  size = 'regular',
  className,
}: SegmentedControlProps<V>) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        'inline-flex max-w-full gap-0.5 overflow-x-auto rounded-md border border-rule bg-sunk',
        TRACK[size],
        className,
      )}
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          aria-label={isShortened(o, size) ? o.label : undefined}
          title={isShortened(o, size) ? o.label : undefined}
          onClick={() => onChange(o.value)}
          className={cn(
            'inline-flex min-h-11 items-center whitespace-nowrap rounded-sm text-xs',
            SEGMENT[size],
            o.value === value
              ? 'bg-raised font-semibold text-ink shadow-[0_0_0_1px_var(--rule-strong)]'
              : 'font-medium text-ink-2 hover:text-ink',
          )}
        >
          <SegmentBody option={o} size={size} />
          {o.count !== undefined && (
            <span className="font-medium text-ink-3 tabular-nums">{o.count}</span>
          )}
        </button>
      ))}
    </div>
  );
}
