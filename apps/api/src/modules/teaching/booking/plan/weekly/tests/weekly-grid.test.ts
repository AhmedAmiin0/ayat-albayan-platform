import { describe, expect, it } from 'vitest';
import type { Conflict } from '@ab/schedule';
import { weekStarts, weeklyDays } from '@/modules/teaching/booking/plan/weekly/weekly-grid';

const NOW = new Date('2026-10-01T00:00:00Z');
const input = { from: '2026-10-25', weeks: 1, tz: 'Asia/Riyadh', stepMin: 30, durationMin: 45 };
const startOf = (tz: string, date: string, time: string) => {
  const starts = weekStarts({ ...input, tz, from: date, now: NOW });
  return starts.find((s) => s.date === date && s.time === time)?.starts_at.toISOString();
};
const at = (startsAt: string, kind: Conflict['kind']): Conflict => {
  return { kind, startsAt, endsAt: startsAt };
};

describe('weekStarts: every step from midnight on the course zone clock', () => {
  it('Riyadh: 7 days × 48 half-hours, each dated, its weekday and wall time kept', () => {
    const starts = weekStarts({ ...input, now: NOW });
    expect(starts).toHaveLength(7 * 48);
    expect(starts[0]).toEqual({
      date: '2026-10-25',
      weekday: 0,
      time: '00:00',
      starts_at: new Date('2026-10-24T21:00:00Z'),
      ends_at: new Date('2026-10-24T21:45:00Z'),
    });
    expect(starts.at(-1)).toMatchObject({ date: '2026-10-31', weekday: 6, time: '23:30' });
  });

  it('Cairo leaves summer time on 30 Oct: 17:00 is 14:00Z before and 15:00Z after', () => {
    expect(startOf('Africa/Cairo', '2026-10-29', '17:00')).toBe('2026-10-29T14:00:00.000Z');
    expect(startOf('Africa/Cairo', '2026-10-31', '17:00')).toBe('2026-10-31T15:00:00.000Z');
  });

  it('a DST week (New York, 1 Nov): 09:00 stays 09:00 on both sides', () => {
    const starts = weekStarts({ ...input, tz: 'America/New_York', from: '2026-10-31', now: NOW });
    const nine = starts.filter((s) => s.time === '09:00').map((s) => s.starts_at.toISOString());
    expect(nine.slice(0, 2)).toEqual(['2026-10-31T13:00:00.000Z', '2026-11-01T14:00:00.000Z']);
  });

  it('a :45 zone (Kathmandu): midnight is 18:15Z the day before', () => {
    expect(startOf('Asia/Kathmandu', '2026-10-25', '00:00')).toBe('2026-10-24T18:15:00.000Z');
  });

  it('passed starts are dropped: «now» itself is not offered', () => {
    const now = new Date('2026-10-25T12:00:00Z'); // 15:00 Riyadh
    const first = weekStarts({ ...input, now })[0];
    expect(first).toMatchObject({ date: '2026-10-25', time: '15:30' });
  });

  it('a step that does not divide the day stops before midnight (45: last 23:15)', () => {
    const starts = weekStarts({ ...input, stepMin: 45, now: NOW });
    const day = starts.filter((s) => s.date === '2026-10-25');
    expect(day).toHaveLength(32);
    expect(day.at(-1)?.time).toBe('23:15');
  });
});

describe('weeklyDays: each weekday’s times with the dates they clash on', () => {
  const starts = weekStarts({ ...input, weeks: 2, now: new Date('2026-10-25T12:00:00Z') });
  const sunday = (days: ReturnType<typeof weeklyDays>) => days[0]?.times ?? [];

  it('all seven weekdays, times in clock order although the first Sunday’s morning passed', () => {
    const days = weeklyDays(starts, []);
    expect(days.map((d) => d.weekday)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(sunday(days)).toHaveLength(48);
    expect(sunday(days)[0]).toEqual({ time: '00:00', busy: [] });
    expect(days.every((d) => d.times.every((t) => t.busy.length === 0))).toBe(true);
  });

  it('one date’s clashes: its kinds once each, in findConflicts’ order', () => {
    const sun17 = '2026-10-25T14:00:00.000Z';
    const conflicts = [at(sun17, 'time_off'), at(sun17, 'teacher_busy'), at(sun17, 'teacher_busy')];
    const time = sunday(weeklyDays(starts, conflicts)).find((t) => t.time === '17:00');
    expect(time?.busy).toEqual([{ date: '2026-10-25', kinds: ['time_off', 'teacher_busy'] }]);
  });

  it('outside the hours every week: left out; one week only: kept with that date', () => {
    const outside = (iso: string) => at(iso, 'outside_availability');
    const conflicts = [
      outside('2026-10-26T00:00:00.000Z'), // Mon 26 Oct 03:00
      outside('2026-11-02T00:00:00.000Z'), // Mon 2 Nov 03:00
      outside('2026-10-26T01:00:00.000Z'), // Mon 26 Oct 04:00 only
    ];
    const monday = weeklyDays(starts, conflicts)[1]?.times ?? [];
    expect(monday.find((t) => t.time === '03:00')).toBeUndefined();
    const four = monday.find((t) => t.time === '04:00');
    expect(four?.busy).toEqual([{ date: '2026-10-26', kinds: ['outside_availability'] }]);
    expect(monday).toHaveLength(47);
  });

  it('nothing to read: every weekday empty', () => {
    expect(weeklyDays([], []).every((d) => d.times.length === 0)).toBe(true);
  });
});
