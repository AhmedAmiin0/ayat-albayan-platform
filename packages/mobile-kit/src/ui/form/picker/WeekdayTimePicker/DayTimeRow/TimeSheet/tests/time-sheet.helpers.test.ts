import { counted } from '@ab/core';
import { aWeeklyRead } from '@ab/shared/testing';
import { t } from '../../../../../../../lib/i18n/i18n';
import { timesOf } from '../../../week-rows';
import type { DayRow, RowContext } from '../../../WeekdayTimePicker.types';
import { busyNotes, chipOf, emptyLine, firstPart, partPills, weekTimesOf } from '../time-sheet.helpers';

const read = aWeeklyRead().busy(0, '17:00', ['2026-10-11']).only(1, ['09:00']).build();
const ctx: RowContext = {
  tz: 'Asia/Riyadh',
  teacherTz: 'Asia/Riyadh',
  viewer: { tz: 'Asia/Riyadh', cycle: '12' },
  blockBusy: true,
  usual: null,
  days: [],
  span: { from: '2026-10-04', to: '2026-10-25' },
  loading: false,
};
const rowOf = (weekday: number, time: string | null): DayRow => ({
  pick: { weekday, time },
  times: timesOf(read, weekday),
  firstDate: null,
});
const chipAt = (row: DayRow, time: string, at = ctx) =>
  weekTimesOf(row, at).filter((one) => one.time === time).map((one) => chipOf(one, at))[0];

test('a free chip reads its clock on the viewer’s 12 h cycle and is named by it alone', () => {
  expect(chipAt(rowOf(0, null), '17:30')).toMatchObject({
    label: '5:30 م',
    sub: null,
    name: '5:30 م',
    disabled: false,
  });
});

test('a busy chip: sales cannot take it and hear why; the admin can', () => {
  const word = counted(t.courseDays.status.busyOn, 1);
  const sales = chipAt(rowOf(0, null), '17:00');
  expect(sales).toMatchObject({ sub: `▲ ${word}`, disabled: true, busy: true });
  expect(sales?.hint).toBe(t.courseDays.status.blocked);
  const admin = chipAt(rowOf(0, null), '17:00', { ...ctx, blockBusy: false });
  expect(admin).toMatchObject({ disabled: false, hint: t.courseDays.status.overrideLater });
});

test('a time busy in every week of the course says so, not a count of weeks', () => {
  const weeks = ['2026-10-04', '2026-10-11', '2026-10-18', '2026-10-25'];
  const full = aWeeklyRead().busy(0, '20:00', weeks).build();
  const row = { pick: { weekday: 0, time: null }, times: timesOf(full, 0), firstDate: null };
  const word = t.courseDays.status.busyAll;
  expect(chipAt(row, '20:00')).toMatchObject({ sub: `▲ ${word}`, name: `8:00 م${t.common.listSeparator}${word}` });
});

test('a picked chip stays choosable for sales even when busy', () => {
  const chip = chipAt(rowOf(0, '17:00'), '17:00');
  expect(chip).toMatchObject({ checked: true, disabled: false, sub: `✓ ${t.courseDays.status.picked}` });
});

test('parts with no time that day are off; the open part falls back to one with times', () => {
  const monday = rowOf(1, null);
  const pills = partPills(weekTimesOf(monday, ctx));
  expect(pills.map((pill) => pill.disabled)).toEqual([false, true, true, true]);
  const evening = { ...ctx, usual: '18:00' };
  expect(firstPart(monday, evening, weekTimesOf(monday, evening))).toBe('morning');
});

test('busy notes name each busy time and its dates; sales also hear why', () => {
  const times = weekTimesOf(rowOf(0, null), ctx).filter((one) => one.part === 'evening');
  const notes = busyNotes(times, ctx);
  expect(notes).toHaveLength(2);
  expect(notes[0]).toMatch(/^▲ 5:00 م: /);
  expect(notes[1]).toBe(t.courseDays.status.blocked);
  const admin = busyNotes(times, { ...ctx, blockBusy: false });
  expect(admin).toEqual([notes[0], t.courseDays.status.overrideLater]);
});

test('an empty day says loading while the read runs, else that the teacher has no time', () => {
  expect(emptyLine({ ...ctx, loading: true }, 0)).toBe(t.common.loading);
  expect(emptyLine(ctx, 0)).toBe(t.schedule.noWindows);
  expect(emptyLine(ctx, 3)).toBeNull();
});
