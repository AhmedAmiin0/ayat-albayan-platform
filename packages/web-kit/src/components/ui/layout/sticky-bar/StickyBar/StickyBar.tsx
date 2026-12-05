import type { StickyBarProps } from './StickyBar.types';
import { stickyBarClass } from './sticky-bar.helpers';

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
      className={stickyBarClass(surface, className)}
    >
      {children}
    </div>
  );
}
