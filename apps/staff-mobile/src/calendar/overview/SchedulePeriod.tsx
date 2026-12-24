import { isCurrentPeriod, stepPeriod, type SchedulePeriod as Period } from '@ab/schedule';
import { View } from 'react-native';
import { FilterPills, PeriodSwitcher, space, t } from '@ab/mobile-kit';
import { periodArrows, periodLabel, periodPills } from '@/calendar/views/period-text';

interface SchedulePeriodProps {
  period: Period;
  /** The picked day (the viewer's calendar); the week or month shown is the one around it. */
  date: string;
  today: string;
  onDate: (date: string) => void;
  /** The day / week / month switch, kept on this row so the list starts one row higher. */
  onPeriod?: (period: Period) => void;
}

/**
 * ‹ date › and the period pills on one row of a 360pt phone: the date takes what the dense pills
 * leave and shrinks on its line; both row items size themselves, so neither grows over the other.
 */
export function SchedulePeriod({ period, date, today, onDate, onPeriod }: SchedulePeriodProps) {
  const arrows = periodArrows(period);
  return (
    <View
      testID="schedule-period"
      style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}
    >
      <View style={{ flex: 1, minWidth: 0 }}>
        <PeriodSwitcher
          label={periodLabel(period, date)}
          current={isCurrentPeriod(period, date, today)}
          prevLabel={arrows.prev}
          nextLabel={arrows.next}
          onPrev={() => onDate(stepPeriod(period, date, -1))}
          onNext={() => onDate(stepPeriod(period, date, 1))}
          onToday={() => onDate(today)}
        />
      </View>
      {onPeriod ? (
        <View style={{ flexShrink: 1 }}>
          <FilterPills
            dense
            role="radiogroup"
            accessibilityLabel={t.schedule.periodLabel}
            items={periodPills()}
            value={period}
            onChange={onPeriod}
          />
        </View>
      ) : null}
    </View>
  );
}
