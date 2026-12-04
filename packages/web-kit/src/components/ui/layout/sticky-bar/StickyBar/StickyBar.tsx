import { cn } from '@ab/web-kit/lib/utils';
import type { StickyBarProps } from './StickyBar.types';

const SURFACE = { page: 'bg-page', card: 'bg-card' } as const;

/**
 * A form's actions pinned to the bottom of the page's one scroll area (docs/66 section 1), so a
 * long form keeps its save or send in view. Sticky stops at its parent's end, so two forms on one
 * page each keep their own bar while they are on screen. It never scrolls on its own.
 */
export function StickyBar({ children, label, surface = 'page', className }: StickyBarProps) {
  return (
    <div
      role={label ? 'group' : undefined}
      aria-label={label}
      className={cn(
        'sticky bottom-0 z-10 grid gap-2 border-t border-rule py-3',
        SURFACE[surface],
        className,
      )}
    >
      {children}
    </div>
  );
}
