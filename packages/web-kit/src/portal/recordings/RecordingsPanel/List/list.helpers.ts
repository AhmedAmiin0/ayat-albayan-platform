import type { PortalRecording } from '@ab/shared';
import { dateText } from '@ab/time';
import { locale } from '@ab/web-kit/lib/i18n/locale';
import { scrollBehavior } from '@ab/web-kit/lib/motion/reduced-motion';

export const monthName = (month: string): string =>
  dateText(
    new Date(`${month}-01T00:00:00Z`),
    { tz: 'UTC', locale },
    { month: 'long', year: 'numeric' },
  );

/** One row per lesson (the newest part stands for it). */
export const firstParts = (rows: readonly PortalRecording[]): PortalRecording[] =>
  rows.filter((r, i, all) => all.findIndex((x) => x.lesson_id === r.lesson_id) === i);

/**
 * A row far down picks a lesson whose card sits above it: the card comes into view (smoothly,
 * unless motion is reduced) so the family sees what changed. A card in view stays still.
 */
export function bringIntoView(el: HTMLElement | null): void {
  if (!el || el.getBoundingClientRect().top >= 0) return;
  el.scrollIntoView({ block: 'start', behavior: scrollBehavior() });
}
