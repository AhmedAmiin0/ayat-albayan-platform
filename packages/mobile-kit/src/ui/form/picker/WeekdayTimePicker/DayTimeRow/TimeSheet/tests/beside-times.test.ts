import { t } from '../../../../../../../lib/i18n/i18n';
import type { RowContext } from '../../../WeekdayTimePicker.types';
import { besideTimes } from '../beside-times';

const row = { pick: { weekday: 0, time: '17:00' }, times: [], firstDate: '2026-10-04' };
const ctx: RowContext = {
  tz: 'Asia/Riyadh',
  teacherTz: 'Europe/London',
  viewer: { tz: 'Asia/Riyadh', cycle: '24' },
  blockBusy: true,
  usual: null,
  days: [],
  span: { from: '2026-10-04', to: '2026-10-25' },
  loading: false,
};

test('beside the student’s time: the teacher’s own clock, and the viewer’s when it differs', () => {
  expect(besideTimes(row, ctx)).toEqual([t.lessonTimes.teacherTime.replace('{time}', '15:00')]);
  const london = { ...ctx, viewer: { tz: 'Europe/London', cycle: '24' as const } };
  expect(besideTimes(row, london)).toEqual([
    t.lessonTimes.viewerTime.replace('{time}', '15:00'),
    t.lessonTimes.teacherTime.replace('{time}', '15:00'),
  ]);
  expect(besideTimes(row, { ...ctx, teacherTz: 'Asia/Riyadh' })).toEqual([]);
});

test('nothing beside a day with no time or no lesson date yet', () => {
  expect(besideTimes({ ...row, pick: { weekday: 0, time: null } }, ctx)).toEqual([]);
  expect(besideTimes({ ...row, firstDate: null }, ctx)).toEqual([]);
});
