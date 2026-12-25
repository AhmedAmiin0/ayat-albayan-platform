import { describe, expect, it } from 'vitest';
import { allDayRows } from '../../free-slots/free-slots';
import { findConflicts } from '../conflicts';

const P = {
  starts_at: new Date('2026-10-04T14:00:00Z'),
  ends_at: new Date('2026-10-04T14:45:00Z'),
};
const base = { teacherLessons: [], studentLessons: [], timeOff: [] };

describe('findConflicts — a very long series (R-SCH-04)', () => {
  // One shared occurrence keeps the build and the window expansion cheap; the count matters.
  it('more starts than a call can spread (250,000): the span is folded, no RangeError', () => {
    const proposed = Array.from({ length: 250_000 }, () => P);
    expect(() => Math.min(...proposed.map((p) => p.starts_at.getTime()))).toThrow(RangeError);
    const allDay = allDayRows('Africa/Cairo');
    expect(findConflicts({ ...base, proposed, availability: allDay })).toEqual([]);
  }, 30_000);
});
