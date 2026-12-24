import { SegmentedControl, t } from '@ab/web-kit';
import { PeriodNav } from '@/features/teaching/schedule/period';
import { DAY_STYLE_OPTIONS, WEEK_STYLE_OPTIONS } from './schedule-nav.helpers';
import type { ScheduleNavProps } from './ScheduleNav.types';

/**
 * Day, week or month in the viewer's zone (R-SCH-01); the day's style (detailed or compact) and
 * the week's (calendar or table by teacher) beside the steps, each only in its period.
 */
export function ScheduleNav({ view, today, ...on }: ScheduleNavProps) {
  return (
    <PeriodNav
      period={view.period}
      date={view.date}
      today={today}
      note={t.schedule.viewerTime}
      onPeriod={on.onPeriod}
      onStep={on.onStep}
      onToday={on.onToday}
    >
      {view.period === 'day' && (
        <SegmentedControl
          label={t.schedule.dayStyleLabel}
          options={DAY_STYLE_OPTIONS}
          value={view.dayStyle}
          onChange={on.onDayStyle}
        />
      )}
      {view.period === 'week' && (
        <SegmentedControl
          label={t.schedule.weekStyleLabel}
          options={WEEK_STYLE_OPTIONS}
          value={view.weekStyle}
          onChange={on.onWeekStyle}
        />
      )}
    </PeriodNav>
  );
}
