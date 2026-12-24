import { t } from '@ab/web-kit/lib/i18n/i18n';
import { fillSlots, groupLabel } from '@ab/web-kit/schedule/calendar/calendar-text';
import type { GroupButtonProps } from './GroupButton.types';

/** Lessons that do not fit side by side: their count, opened as a list. */
export function GroupButton({ block, date, style, onPress }: GroupButtonProps) {
  const count = block.items.length;
  return (
    <button
      type="button"
      aria-label={groupLabel({ count, date, start: block.start, end: block.end })}
      aria-haspopup="dialog"
      style={style}
      onClick={onPress}
      className="absolute grid min-h-11 content-center justify-items-center overflow-hidden rounded-sm border border-dashed border-rule-strong bg-sunk px-1 text-2xs font-semibold text-ink transition-colors hover:z-10 hover:bg-raised focus-visible:z-10"
    >
      <span className="tabular-nums">{fillSlots(t.scheduleViews.more, { n: String(count) })}</span>
    </button>
  );
}
