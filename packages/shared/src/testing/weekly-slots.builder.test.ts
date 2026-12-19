import { describe, expect, it } from 'vitest';
import { weeklySlotsResponseSchema } from '../schedule/booking/weekly-slots.schemas';
import { aWeeklyRead } from './weekly-slots.builder';

const timesOf = (weekday: number) =>
  aWeeklyRead()
    .busy(0, '17:00', ['2026-10-18'])
    .only(1, ['09:00', '09:30'])
    .build()
    .days.find((day) => day.weekday === weekday)?.times;

describe('aWeeklyRead', () => {
  it('reads as the API answers: every weekday free on the half hour', () => {
    const read = weeklySlotsResponseSchema.parse(aWeeklyRead().build());
    expect(read.days).toHaveLength(7);
    expect(read.days[0]?.times).toHaveLength(48);
    expect(read.days[0]?.times.at(-1)).toEqual({ time: '23:30', busy: [] });
  });

  it('makes one time busy on its dates and narrows a day to its times', () => {
    expect(timesOf(0)?.find((one) => one.time === '17:00')?.busy).toEqual([
      { date: '2026-10-18', kinds: ['teacher_busy'] },
    ]);
    expect(timesOf(0)?.find((one) => one.time === '17:30')?.busy).toEqual([]);
    expect(timesOf(1)?.map((one) => one.time)).toEqual(['09:00', '09:30']);
  });

  it('takes other read fields and leaves the base untouched for the next test', () => {
    expect(aWeeklyRead().with({ teacher_tz: 'Europe/London' }).build().teacher_tz).toBe(
      'Europe/London',
    );
    expect(aWeeklyRead().build().teacher_tz).toBe('Asia/Riyadh');
  });
});
