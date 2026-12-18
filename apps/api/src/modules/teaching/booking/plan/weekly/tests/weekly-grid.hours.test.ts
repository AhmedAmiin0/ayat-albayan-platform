import { allDayRows } from '@ab/schedule';
import { describe, expect, it } from 'vitest';
import { inHours, weekStarts } from '@/modules/teaching/booking/plan/weekly/weekly-grid';

// Sundays 16:00–22:00 Cairo: 13:00–19:00Z on 25 Oct (+3), 14:00–20:00Z on 1 Nov (+2). In Riyadh
// (+3) 16:00 fits only the first Sunday and 22:00 only the second.

const NOW = new Date('2026-10-01T00:00:00Z');
const SUNDAY = { weekday: 0, start_time: '16:00', end_time: '22:00', tz: 'Africa/Cairo' };
const input = { from: '2026-10-25', weeks: 2, tz: 'Asia/Riyadh', stepMin: 30, durationMin: 45 };
const starts = weekStarts({ ...input, now: NOW });
const datesAt = (kept: ReturnType<typeof inHours>, time: string) =>
  kept.filter((s) => s.time === time).map((s) => s.date);

describe('inHours: only the times weeklyDays can offer reach findConflicts', () => {
  it('a time inside the hours on one week keeps every week of it; never inside: left out', () => {
    const kept = inHours(starts, [SUNDAY]);
    expect(datesAt(kept, '16:00')).toEqual(['2026-10-25', '2026-11-01']);
    expect(datesAt(kept, '22:00')).toEqual(['2026-10-25', '2026-11-01']);
    expect(datesAt(kept, '15:30')).toEqual([]);
    expect(kept.every((s) => s.weekday === 0)).toBe(true);
  });

  it('always available (all-day rows): nothing is left out', () => {
    expect(inHours(starts, allDayRows('Asia/Riyadh'))).toEqual(starts);
  });

  it('no hours, or nothing to read: nothing', () => {
    expect(inHours(starts, [])).toEqual([]);
    expect(inHours([], [SUNDAY])).toEqual([]);
  });
});
