import { Button, cn } from '@ab/web-kit';
import { quickFilters } from './quick-filters.helpers';
import type { QuickFiltersProps } from './QuickFilters.types';

export function QuickFilters({ onFilter, ...props }: QuickFiltersProps) {
  return (
    <div className="flex min-w-0 flex-wrap gap-2.5">
      {quickFilters(props).map(({ label, count, on, patch }) => (
        <Button
          key={label}
          variant="secondary"
          aria-pressed={on}
          className={cn(on && 'border-lapis bg-accent enabled:hover:bg-accent')}
          onClick={() => onFilter(patch)}
        >
          {label}
          <span className="font-semibold text-lapis tabular-nums">{count}</span>
        </Button>
      ))}
    </div>
  );
}
