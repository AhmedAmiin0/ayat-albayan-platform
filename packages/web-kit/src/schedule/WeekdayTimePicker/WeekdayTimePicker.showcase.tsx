import type { DayPick } from '@ab/schedule';
import { SHOWCASE_FRAMES } from '@ab/web-kit/components/ui/showcase-frames';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { DayToggles } from './DayToggles';
import { WeekdayTimePicker } from './WeekdayTimePicker';
import type { WeekdayTimePickerProps } from './WeekdayTimePicker.types';
import { WEEKLY_FROM, WEEKLY_SEEDS, weeklyRead } from './weekly.fixtures';

const noop = () => undefined;
const course = { tz: 'Asia/Riyadh', startsOn: WEEKLY_FROM, lessonsTotal: 8, usual: null };
const ok = { data: weeklyRead(WEEKLY_SEEDS), isError: false, onRetry: noop };
const firstWeek = weeklyRead([
  { weekday: 3, time: '18:00', busy: ['2026-10-07'] },
  { weekday: 3, time: '19:30' },
]);
const cairo = weeklyRead(WEEKLY_SEEDS, 'Africa/Cairo');
const day = (weekday: number, time: string | null): DayPick => ({ weekday, time });

const base: WeekdayTimePickerProps = {
  days: [],
  onDays: noop,
  most: 2,
  read: ok,
  course,
  blockBusy: false,
};

/** docs/75 §Showcase: every state the picker has; a tap past the plan shows the refusal. */
const STATES: [string, Partial<WeekdayTimePickerProps>][] = [
  ['empty', {}],
  ['one day', { days: [day(0, null)] }],
  ['count reached', { most: 1, days: [day(0, '16:00')] }],
  ['free every week', { days: [day(0, '16:00'), day(3, '19:30')] }],
  ['busy later', { days: [day(0, '17:30')] }],
  ['busy this week', { days: [day(3, '18:00')], read: { ...ok, data: firstWeek } }],
  ['sales blocked', { days: [day(0, '17:30')], blockBusy: true }],
  ['admin overridable', { days: [day(0, '17:30')], blockBusy: false }],
  ['loading', { days: [day(0, null)], read: { ...ok, data: undefined } }],
  ['error', { days: [day(0, null)], read: { data: undefined, isError: true, onRetry: noop } }],
  [
    'long Arabic',
    {
      most: 4,
      days: [day(6, '16:00'), day(0, '16:00'), day(3, '19:30'), day(4, '22:30')],
      read: { ...ok, data: cairo },
      course: { ...course, lessonsTotal: 16 },
    },
  ],
];

/**
 * The lesson-days picker in each state at 360 px, RTL and LTR, light and dark. Nothing moves
 * but the kit button's press, which reduced motion already stills.
 */
export function WeekdayTimePickerShowcase() {
  return (
    <div className="grid gap-3 p-4">
      {SHOWCASE_FRAMES.map((f) => (
        <section
          key={f.key}
          aria-label={f.key}
          dir={f.dir}
          data-theme={f.theme}
          className="grid max-w-90 gap-6 bg-card p-3 text-ink"
        >
          {STATES.map(([name, over]) => (
            <section key={name} aria-label={`${f.key} ${name}`} className="grid gap-2">
              <h3 className="text-xs font-semibold text-ink-3">{name}</h3>
              <WeekdayTimePicker {...base} {...over} />
            </section>
          ))}
          <section aria-label={`${f.key} locked day`} className="grid gap-2">
            <h3 className="text-xs font-semibold text-ink-3">locked day</h3>
            <DayToggles legend={t.booking.pickDays} value={[0, 3]} locked={0} onToggle={noop} />
          </section>
        </section>
      ))}
    </div>
  );
}
