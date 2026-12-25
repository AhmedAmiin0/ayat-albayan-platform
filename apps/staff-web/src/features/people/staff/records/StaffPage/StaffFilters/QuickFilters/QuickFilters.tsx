import { Button, cn } from '@ab/web-kit';
import { quickFilters } from './quick-filters.helpers';
import type { QuickFiltersProps } from './QuickFilters.types';

export function QuickFilters({ onFilter, ...props }: QuickFiltersProps) {
  return (
    <>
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
    </>
  );
}
