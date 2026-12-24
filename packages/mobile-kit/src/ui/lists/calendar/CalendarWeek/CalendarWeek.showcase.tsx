import { weekGrid } from '@ab/client-core';
import { periodDays } from '@ab/schedule';
import { View } from 'react-native';
import { space, useTheme } from '../../../../theme';
import { aCalendarItem } from '../testing/calendar-item.builder';
import type { CalendarItemFixture } from '../testing/calendar-item.types';
import { fixtureDay, fixtureHour, fixtureText } from '../testing/calendar-text';
import { CalendarWeek } from './CalendarWeek';

const DATES = periodDays('week', '2026-10-01');
const NOW = new Date('2026-10-01T08:15:00.000Z');
const LESSONS = [
  aCalendarItem('a').at('10:00', 60).build(),
  aCalendarItem('b').at('13:00', 30).cancelled().build(),
  aCalendarItem('c').at('16:00', 30).build(),
  aCalendarItem('d').at('16:00', 45).build(),
  aCalendarItem('e').at('23:30', 60, '2026-09-29').build(),
];
const view = (lessons: CalendarItemFixture[]) =>
  weekGrid({ lessons, dates: DATES, zone: 'Asia/Riyadh', maxColumns: 1, now: NOW });
const noop = () => undefined;
const words = {
  text: fixtureText,
  day: fixtureDay,
  hour: fixtureHour,
  group: (g: { items: CalendarItemFixture[] }) => `${g.items.length} lessons`,
  onItem: noop,
  onGroup: noop,
  onDay: noop,
};

/**
 * The week with a lone lesson, a cancelled one (dashed outline, struck words), two at one time
 * (one block with the count) and one past midnight, then an empty week, in Arabic and in an LTR
 * frame, in the current scheme (flip the device to dark). Nothing animates, so Reduce Motion
 * shows the same grid. Day heads are 44pt buttons; a short block reaches 44pt through its slop;
 * every block is a button named in full.
 */
export function CalendarWeekShowcase() {
  const { color } = useTheme();
  return (
    <View style={{ gap: space[4], padding: space[4], backgroundColor: color.margin }}>
      <View testID="showcase-rtl" style={{ height: space[7] * 8 }}>
        <CalendarWeek view={view(LESSONS)} {...words} />
      </View>
      <View testID="showcase-ltr" style={{ height: space[7] * 8, direction: 'ltr' }}>
        <CalendarWeek view={view(LESSONS)} {...words} />
      </View>
      <View testID="showcase-empty" style={{ height: space[7] * 4 }}>
        <CalendarWeek view={view([])} {...words} />
      </View>
    </View>
  );
}
