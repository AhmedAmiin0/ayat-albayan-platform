import { periodDays } from '@ab/schedule';
import { describe, expect, it } from 'vitest';
import { weekGrid } from '../week-grid';

const zone = 'Asia/Riyadh';
const dates = periodDays('week', '2026-12-24');
const at = (date: string, hhmm: string, minutes = 30) => ({
  id: `${date}-${hhmm}`,
  starts_at: new Date(`${date}T${hhmm}:00+03:00`).toISOString(),
  ends_at: new Date(Date.parse(`${date}T${hhmm}:00+03:00`) + minutes * 60_000).toISOString(),
});

describe('weekGrid', () => {
  it('lays out seven days around the lessons and marks now', () => {
    const lessons = [at('2026-12-20', '09:00'), at('2026-12-24', '23:30', 30)];
    const grid = weekGrid({
      lessons,
      dates,
      zone,
      maxColumns: 1,
      now: new Date('2026-12-24T15:00:00+03:00'),
    });
    expect(grid.days.map((d) => d.count)).toEqual([0, 1, 0, 0, 0, 1, 0]);
    expect(grid.hours).toEqual({ from: 9, to: 24 });
    expect(grid.now).toEqual({ date: '2026-12-24', minute: 900 });
    expect(grid.scrollTo).toBe(840);
  });

  it('another week scrolls to its first lesson and has no now', () => {
    const lessons = [at('2026-12-21', '16:00'), at('2026-12-22', '11:00')];
    const grid = weekGrid({
      lessons,
      dates,
      zone,
      maxColumns: 3,
      now: new Date('2027-01-05T12:00:00Z'),
    });
    expect([grid.now, grid.scrollTo]).toEqual([null, 660]);
  });

  it('working windows widen the hours, «always available» does not', () => {
    const lessons = [at('2026-12-21', '16:00')];
    const now = new Date('2027-01-05T12:00:00Z');
    const part = [{ starts_at: '2026-12-21T12:00:00+03:00', ends_at: '2026-12-21T22:00:00+03:00' }];
    expect(weekGrid({ lessons, dates, zone, maxColumns: 1, now, windows: part }).hours).toEqual({
      from: 12,
      to: 22,
    });
    const allDay = [
      { starts_at: '2026-12-21T00:00:00+03:00', ends_at: '2026-12-22T00:00:00+03:00' },
    ];
    expect(weekGrid({ lessons, dates, zone, maxColumns: 1, now, windows: allDay }).hours).toEqual({
      from: 16,
      to: 20,
    });
  });

  it('an empty week falls back to the hours given', () => {
    const now = new Date('2027-01-05T12:00:00Z');
    const grid = weekGrid({
      lessons: [],
      dates,
      zone,
      maxColumns: 1,
      now,
      fallback: { from: 8, to: 22 },
    });
    expect([grid.hours, grid.scrollTo]).toEqual([{ from: 8, to: 22 }, 480]);
  });

  it('a lesson across midnight keeps the axis in the evening; its tail sits at the top', () => {
    const lessons = [at('2026-12-21', '17:00'), at('2026-12-21', '23:30', 60)];
    const now = new Date('2027-01-05T12:00:00Z');
    const grid = weekGrid({ lessons, dates, zone, maxColumns: 1, now });
    expect(grid.hours).toEqual({ from: 17, to: 24 });
    const tail = grid.days[3]?.blocks[0];
    expect([tail?.start, tail?.end]).toEqual([17 * 60, 17 * 60 + 15]);
  });

  it('Riyadh «always available» days seen from Cairo never widen the axis', () => {
    const lessons = [at('2026-12-21', '16:00')];
    const now = new Date('2027-01-05T12:00:00Z');
    const week = [{ starts_at: '2026-12-18T21:00:00Z', ends_at: '2026-12-25T21:00:00Z' }];
    const day = [{ starts_at: '2026-12-20T21:00:00Z', ends_at: '2026-12-21T21:00:00Z' }];
    for (const windows of [week, day]) {
      const grid = weekGrid({ lessons, dates, zone: 'Africa/Cairo', maxColumns: 1, now, windows });
      expect(grid.hours).toEqual({ from: 15, to: 19 });
    }
  });

  it('now before the first hour draws no line and scrolls to the first lesson', () => {
    const lessons = [at('2026-12-24', '17:00')];
    const now = new Date('2026-12-24T06:00:00+03:00');
    const grid = weekGrid({ lessons, dates, zone, maxColumns: 1, now });
    expect([grid.now, grid.scrollTo]).toEqual([null, 17 * 60]);
  });
});
