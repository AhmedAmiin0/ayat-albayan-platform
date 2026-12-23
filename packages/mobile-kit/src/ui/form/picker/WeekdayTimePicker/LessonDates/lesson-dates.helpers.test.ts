import { counted } from '@ab/core';
import { courseDates } from '@ab/schedule';
import { calendarDayText } from '@ab/time';
import { t } from '../../../../../lib/i18n/i18n';
import { locale } from '../../../../../lib/i18n/locale';
import { lessonDatesView } from './lesson-dates.helpers';

const dayText = (date: string) => calendarDayText(date, locale, { day: 'numeric', month: 'long' });
const days = [
  { weekday: 0, time: '17:00' },
  { weekday: 4, time: null },
];
const dates = courseDates({
  groups: [
    { startTimeLocal: '17:00', byday: [0] },
    { startTimeLocal: '00:00', byday: [4] },
  ],
  startsOn: '2026-10-04',
  lessonsTotal: 3,
  tz: 'Asia/Riyadh',
});

test('no dates yet: the empty title and no list', () => {
  const view = lessonDatesView({ dates: [], days, busy: new Map(), cycle: '24' });
  expect(view).toEqual({ title: t.courseDays.preview.empty, lines: [] });
});

test('the count with the first and last dates, then each weekday with ▲ on a clash', () => {
  const busy = new Map([[0, ['2026-10-11']]]);
  const view = lessonDatesView({ dates, days, busy, cycle: '24' });
  expect(view?.title).toBe(
    counted(t.courseDays.preview.count, 3)
      .replace('{first}', dayText('2026-10-04'))
      .replace('{last}', dayText('2026-10-11')),
  );
  const sep = t.common.listSeparator;
  expect(view?.lines[0]).toEqual({
    weekday: 0,
    heading: t.booking.dayAt.replace('{day}', t.enums.weekday['0']).replace('{time}', '17:00'),
    dates: [dayText('2026-10-04'), `▲ ${dayText('2026-10-11')}`].join(sep),
    clash: t.courseDays.preview.clash.replace('{date}', dayText('2026-10-11')),
  });
  expect(view?.lines[1]).toMatchObject({ heading: t.enums.weekday['4'], clash: null });
});
