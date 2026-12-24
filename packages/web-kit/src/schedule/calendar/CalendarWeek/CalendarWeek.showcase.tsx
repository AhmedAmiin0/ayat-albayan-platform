import {
  aLesson,
  fixtureEntry,
  fixtureWeek,
  type FixtureLesson,
} from '@ab/web-kit/schedule/calendar/testing/calendar.fixture';
import { ShowcaseStates } from '@ab/web-kit/schedule/calendar/testing/ShowcaseStates';
import { CalendarWeek } from './CalendarWeek';

const noop = () => undefined;
const SUNDAY = '2026-10-04';
const NOW = '2026-10-04T15:30:00.000Z';
const LONG = 'عبد الرحمن بن عبد العزيز وأخته فاطمة الزهراء';

/** docs/75 §Showcase: every state of the week calendar. */
const STATES: [string, FixtureLesson[], string][] = [
  ['empty', [], NOW],
  ['one lesson', [aLesson({ id: 'A', date: SUNDAY, hour: 17 })], NOW],
  [
    'side by side and a group',
    ['A', 'B', 'C', 'D', 'E'].map((id) => aLesson({ id, date: SUNDAY, hour: 17 })),
    NOW,
  ],
  ['across midnight', [aLesson({ id: 'A', date: SUNDAY, hour: 23, minutes: 90 })], NOW],
  ['cancelled', [{ ...aLesson({ id: 'A', date: SUNDAY, hour: 18 }), status: 'cancelled' }], NOW],
  ['short lesson, 44px target', [aLesson({ id: 'A', date: SUNDAY, hour: 18, minutes: 15 })], NOW],
  ['long Arabic', [{ ...aLesson({ id: 'A', date: SUNDAY, hour: 17 }), student: LONG }], NOW],
  ['another week', [aLesson({ id: 'A', date: SUNDAY, hour: 17 })], '2026-11-01T10:00:00.000Z'],
];

/**
 * The week calendar in each state, RTL and LTR, light and dark. Only colour transitions move,
 * and the page scroll to the first hour jumps when the reader asks for less motion.
 */
export function CalendarWeekShowcase() {
  return (
    <ShowcaseStates
      states={STATES.map(([name, lessons, now]) => [
        name,
        <CalendarWeek
          key={name}
          view={fixtureWeek(lessons, now)}
          entry={fixtureEntry}
          onLesson={noop}
          onDay={noop}
        />,
      ])}
    />
  );
}
