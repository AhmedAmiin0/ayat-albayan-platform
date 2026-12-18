import type { DayPick } from '@ab/schedule';
import { aWeeklyRead } from '@ab/shared/testing';
import { useState } from 'react';
import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { space } from '../../../../theme';
import { DayToggles } from './DayToggles';
import { WeekdayTimePicker } from './WeekdayTimePicker';
import type { WeekdayTimePickerProps } from './WeekdayTimePicker.types';

type Over = Partial<Omit<WeekdayTimePickerProps, 'days' | 'onChange'>>;

interface Case {
  key: string;
  start: DayPick[];
  over?: Over;
}

const noop = () => undefined;
const sun = (time: string): DayPick => ({ weekday: 0, time });
const thu = (time: string): DayPick => ({ weekday: 4, time });
const unread = (failed: boolean) => ({ data: undefined, failed, retry: noop });
const CASABLANCA = { tz: 'Africa/Casablanca', startsOn: '2026-10-04', lessonsTotal: 24 };
const LONDON = { tz: 'Europe/London', cycle: '24' } as const;
const busyOn = (date: string) => ({
  data: aWeeklyRead().busy(0, '17:00', [date]).build(),
  failed: false,
  retry: noop,
});

/** docs/75's showcase states; the device's theme gives light or dark. */
const CASES: Case[] = [
  { key: 'empty', start: [] },
  { key: 'one-day', start: [sun('17:00')], over: { most: 1 } },
  { key: 'count-reached', start: [sun('17:00'), thu('18:00')] },
  { key: 'free-every-week', start: [sun('16:00'), thu('18:00')] },
  { key: 'busy-later', start: [sun('17:00')], over: { read: busyOn('2026-10-25') } },
  { key: 'busy-this-week', start: [sun('17:00')], over: { read: busyOn('2026-10-04') } },
  {
    key: 'sales-blocked',
    start: [sun('17:00'), thu('18:00')],
    over: { read: busyOn('2026-10-18') },
  },
  {
    key: 'admin-overridable',
    start: [sun('17:00'), thu('18:00')],
    over: { read: busyOn('2026-10-18'), blockBusy: false, most: 7 },
  },
  { key: 'loading', start: [sun('17:00')], over: { read: unread(false) } },
  { key: 'error', start: [sun('17:00')], over: { read: unread(true) } },
  {
    key: 'long-arabic',
    start: [sun('05:00')],
    over: { most: 3, course: CASABLANCA },
  },
];

const base = (over: Over = {}): Omit<WeekdayTimePickerProps, 'days' | 'onChange'> => ({
  most: 2,
  read: { data: aWeeklyRead().build(), failed: false, retry: noop },
  course: { tz: 'Asia/Riyadh', startsOn: '2026-10-04', lessonsTotal: 8 },
  viewer: { tz: 'Asia/Riyadh', cycle: '12' },
  blockBusy: true,
  usual: null,
  next: { label: t.booking.next, onPress: noop },
  ...over,
});

function Demo({ start, over }: Omit<Case, 'key'>) {
  const [days, setDays] = useState(start);
  return <WeekdayTimePicker {...base(over)} days={days} onChange={setDays} />;
}

function LockedDay() {
  const [days, setDays] = useState<number[]>([3]);
  return <DayToggles value={days} onChange={setDays} label={t.booking.pickDays} locked={3} />;
}

/**
 * The kit WeekdayTimePicker in every docs/75 state, plus the locked day of DayToggles and an LTR
 * frame (on a 24 h clock). The sheet is native and nothing else moves, so reduced motion needs no
 * variant; every target is a 44 pt pill, chip or row.
 */
export function WeekdayTimePickerShowcase() {
  return (
    <View style={{ gap: space[6], padding: space[4] }}>
      {CASES.map((c) => (
        <View key={c.key} testID={`showcase-${c.key}`}>
          <Demo start={c.start} over={c.over} />
        </View>
      ))}
      <View testID="showcase-locked-day">
        <LockedDay />
      </View>
      <View testID="showcase-ltr" style={{ direction: 'ltr' }}>
        <Demo start={[sun('17:00')]} over={{ viewer: LONDON }} />
      </View>
    </View>
  );
}
