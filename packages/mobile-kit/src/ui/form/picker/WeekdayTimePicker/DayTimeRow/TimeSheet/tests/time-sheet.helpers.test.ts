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
  expect(chipAt(rowOf(0, null), '17:00', { ...ctx, blockBusy: false })?.disabled).toBe(false);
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
  expect(busyNotes(times, { ...ctx, blockBusy: false })).toHaveLength(1);
});

test('an empty day says loading while the read runs, else that the teacher has no time', () => {
  expect(emptyLine({ ...ctx, loading: true }, 0)).toBe(t.common.loading);
  expect(emptyLine(ctx, 0)).toBe(t.schedule.noWindows);
  expect(emptyLine(ctx, 3)).toBeNull();
});
