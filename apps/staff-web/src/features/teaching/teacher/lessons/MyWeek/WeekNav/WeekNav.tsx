import { addDays } from '@ab/time';
import { Button, Icon, t } from '@ab/web-kit';
import { dayMonthLabel } from '@/features/teaching/schedule';
import type { WeekNavProps } from './WeekNav.types';

export function WeekNav({ week, thisWeek, onWeek }: WeekNavProps) {
  return (
    <div
      role="group"
      aria-label={t.booking.weekNav}
      className="mb-4 flex flex-wrap items-center gap-2"
    >
      <Button type="button" variant="secondary" size="sm" onClick={() => onWeek(addDays(week, -7))}>
        <Icon name="chevron-right" />
        {t.schedule.prevWeek}
      </Button>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        disabled={week === thisWeek}
        onClick={() => onWeek(thisWeek)}
      >
        {t.schedule.thisWeek}
      </Button>
      <Button type="button" variant="secondary" size="sm" onClick={() => onWeek(addDays(week, 7))}>
        {t.schedule.nextWeek}
        <Icon name="chevron-left" />
      </Button>
      <span className="ms-1 text-sm font-semibold tabular-nums">
        {t.schedule.weekOf.replace('{date}', dayMonthLabel(week))}
      </span>
      <span className="text-xs text-ink-3">{t.schedule.viewerTime}</span>
    </div>
  );
}
