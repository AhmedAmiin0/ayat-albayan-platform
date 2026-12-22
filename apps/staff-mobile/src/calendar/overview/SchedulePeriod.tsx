import { View } from 'react-native';
import { FilterPills, PeriodSwitcher, space, t } from '@ab/mobile-kit';
import type { ScheduleView } from './overview';
import { viewPills } from './schedule-filter';
import { addDays, dayLabel, weekLabel, weekStart } from '@/calendar/lib/week';

interface SchedulePeriodProps {
  view: ScheduleView;
  /** The picked day (the viewer's calendar); the week view shows its week. */
  date: string;
  today: string;
  onDate: (date: string) => void;
  /** The day / week switch, kept on this row so the list starts one row higher. */
  onView?: (view: ScheduleView) => void;
}

export function SchedulePeriod({ view, date, today, onDate, onView }: SchedulePeriodProps) {
  const day = view === 'day';
  const step = day ? 1 : 7;
  return (
    <View
      testID="schedule-period"
      style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}
    >
      <View style={{ flex: 1 }}>
        <PeriodSwitcher
          label={day ? dayLabel(date) : weekLabel(weekStart(date))}
          current={day ? date === today : weekStart(date) === weekStart(today)}
          prevLabel={day ? t.calendar.prevDay : t.schedule.prevWeek}
          nextLabel={day ? t.calendar.nextDay : t.schedule.nextWeek}
          onPrev={() => onDate(addDays(date, -step))}
          onNext={() => onDate(addDays(date, step))}
          onToday={() => onDate(today)}
        />
      </View>
      {onView ? (
        <FilterPills
          role="radiogroup"
          fit
          accessibilityLabel={t.schedule.viewLabel}
          items={viewPills()}
          value={view}
          onChange={onView}
        />
      ) : null}
    </View>
  );
}
