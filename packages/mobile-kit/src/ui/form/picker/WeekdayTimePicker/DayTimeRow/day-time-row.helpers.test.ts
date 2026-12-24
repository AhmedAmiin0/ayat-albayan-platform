import { counted } from '@ab/core';
import { aWeeklyRead } from '@ab/shared/testing';
import { t } from '../../../../../lib/i18n/i18n';
import { timesOf } from '../week-rows';
import type { DayRow, RowContext } from '../WeekdayTimePicker.types';
import { rowHint, rowStatus, rowTitle, sheetTitle } from './day-time-row.helpers';

const read = aWeeklyRead().busy(0, '17:00', ['2026-10-11', '2026-10-18']).build();
const ctx: RowContext = {
  tz: 'Asia/Riyadh',
  teacherTz: 'Asia/Riyadh',
  viewer: { tz: 'Asia/Riyadh', cycle: '24' },
  blockBusy: true,
  usual: null,
  days: [],
  span: { from: '2026-10-04', to: '2026-10-25' },
  loading: false,
};
const row = (time: string | null): DayRow => ({
  pick: { weekday: 0, time },
  times: timesOf(read, 0),
  firstDate: '2026-10-04',
});
const sunday = t.enums.weekday['0'];

test('the title is the day, then the day at its time; the sheet is named for the day', () => {
  expect(rowTitle(row(null), ctx)).toBe(sunday);
  expect(rowTitle(row('17:00'), ctx)).toBe(
    t.booking.dayAt.replace('{day}', sunday).replace('{time}', '17:00'),
  );
  expect(sheetTitle(row(null))).toBe(t.courseDays.timeFor.replace('{day}', sunday));
});

test('a row says glyph, word and tone: none yet, loading, free, off the grid', () => {
  expect(rowStatus(row(null), ctx)).toEqual({
    tone: 'act',
    glyph: 'hollow',
    label: t.courseDays.status.none,
  });
  expect(rowStatus(row('16:00'), { ...ctx, loading: true }).label).toBe(t.common.loading);
  expect(rowStatus(row('16:00'), ctx)).toEqual({
    tone: 'ok',
    glyph: 'fill',
    label: t.courseDays.status.free,
  });
  expect(rowStatus(row('16:40'), ctx).label).toBe(t.lessonTimes.unchecked);
});

test('a busy time counts its weeks: struck for sales, half for the admin', () => {
  const label = counted(t.courseDays.status.busyOn, 2);
  expect(rowStatus(row('17:00'), ctx)).toEqual({ tone: 'bad', glyph: 'struck', label });
  const admin = { ...ctx, blockBusy: false };
  expect(rowStatus(row('17:00'), admin)).toEqual({ tone: 'act', glyph: 'half', label });
});

test('the row tells a screen reader it opens the day’s times', () => {
  expect(rowHint(row(null))).toBe(t.courseDays.pickFor.replace('{day}', sunday));
});
