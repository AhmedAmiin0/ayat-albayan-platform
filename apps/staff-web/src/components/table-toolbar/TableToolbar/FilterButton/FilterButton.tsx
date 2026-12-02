import { t, cn, Button, Icon } from '@ab/web-kit';
import { CountBadge } from '@/components/table-toolbar/TableToolbar/CountBadge';
import type { FilterButtonProps } from './FilterButton.types';

/** Applied: mint wash, green edge and green glyph, so a filtered table reads at a glance. */
export function FilterButton({ buttonRef, count, compact, onOpen }: FilterButtonProps) {
  return (
    <Button
      ref={buttonRef}
      type="button"
      variant="secondary"
      aria-haspopup="dialog"
      data-applied={count > 0 || undefined}
      onClick={onOpen}
      className={cn(
        'shrink-0',
        compact && 'px-2.5',
        count > 0 && 'border-lapis bg-accent text-ink enabled:hover:bg-accent [&_svg]:text-lapis',
      )}
    >
      <Icon name="sliders" />
      <span className={cn(compact && 'sr-only')}>{t.table.filter}</span>
      <CountBadge count={count} />
    </Button>
  );
}
