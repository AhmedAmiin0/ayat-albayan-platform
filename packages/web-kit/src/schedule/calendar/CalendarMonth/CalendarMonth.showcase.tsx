import { monthDays } from '@ab/client-core';
import {
  aLesson,
  fixtureEntry,
  type FixtureLesson,
} from '@ab/web-kit/schedule/calendar/testing/calendar.fixture';
import { ShowcaseStates } from '@ab/web-kit/schedule/calendar/testing/ShowcaseStates';
import { CalendarMonth } from './CalendarMonth';

const noop = () => undefined;
const SUNDAY = '2026-10-04';
const LONG = 'عبد الرحمن بن عبد العزيز وأخته فاطمة الزهراء';
const at = (id: string, hour: number) => aLesson({ id, date: SUNDAY, hour });

/** docs/75 §Showcase: every state of the month calendar. */
const STATES: [string, FixtureLesson[]][] = [
  ['empty', []],
  ['a few lessons', [at('A', 16), at('B', 18)]],
  ['more than fit', ['A', 'B', 'C', 'D', 'E', 'F'].map((id, i) => at(id, 14 + i))],
  ['cancelled', [{ ...at('A', 16), status: 'cancelled' }]],
  ['long Arabic', [{ ...at('A', 16), student: LONG }]],
];

const weeksOf = (lessons: FixtureLesson[]) =>
  monthDays({ date: SUNDAY, today: SUNDAY, lessons, zone: 'Asia/Riyadh', rows: 4 });

/**
 * The month calendar in each state, RTL and LTR, light and dark; nothing moves but colour
 * transitions. Every day and line is a 44px button on phones.
 */
export function CalendarMonthShowcase() {
  return (
    <ShowcaseStates
      states={STATES.map(([name, lessons]) => [
        name,
        <CalendarMonth
          key={name}
          weeks={weeksOf(lessons)}
          entry={fixtureEntry}
          onLesson={noop}
          onDay={noop}
        />,
      ])}
    />
  );
}
