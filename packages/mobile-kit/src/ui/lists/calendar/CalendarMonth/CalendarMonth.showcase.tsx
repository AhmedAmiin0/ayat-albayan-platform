import { monthDays } from '@ab/client-core';
import { View } from 'react-native';
import { space, useTheme } from '../../../../theme';
import { aCalendarItem } from '../testing/calendar-item.builder';
import { fixtureDay, fixtureText } from '../testing/calendar-text';
import { CalendarMonth } from './CalendarMonth';

const LESSONS = [
  aCalendarItem('a').at('10:00').build(),
  aCalendarItem('b').at('11:00').cancelled().build(),
  aCalendarItem('c').at('12:00').build(),
  aCalendarItem('d').at('13:00').build(),
  aCalendarItem('e').at('10:00', 30, '2026-10-15').build(),
];
const weeks = (lessons: typeof LESSONS) =>
  monthDays({ date: '2026-10-01', today: '2026-10-01', lessons, zone: 'Asia/Riyadh', rows: 3 });
const noop = () => undefined;
const words = { text: fixtureText, day: fixtureDay, onDay: noop, onRows: noop };

/**
 * October 2026 with a busy today (two lines, then «+2»), a cancelled lesson struck through on a
 * dashed bar, and an empty month, in Arabic and in an LTR frame, in the current scheme (flip the
 * device to dark). Nothing animates, so Reduce Motion shows the same month. Every day is a 44pt
 * button named with its lessons.
 */
export function CalendarMonthShowcase() {
  const { color } = useTheme();
  return (
    <View style={{ gap: space[4], padding: space[4], backgroundColor: color.margin }}>
      <View testID="showcase-rtl" style={{ height: space[7] * 10 }}>
        <CalendarMonth weeks={weeks(LESSONS)} {...words} />
      </View>
      <View testID="showcase-ltr" style={{ height: space[7] * 10, direction: 'ltr' }}>
        <CalendarMonth weeks={weeks(LESSONS)} {...words} />
      </View>
      <View testID="showcase-empty" style={{ height: space[7] * 10 }}>
        <CalendarMonth weeks={weeks([])} {...words} />
      </View>
    </View>
  );
}
