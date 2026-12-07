import { describe, expect, it } from 'vitest';
import { byScheduleStatus, scheduleStatusCounts } from '../status-filter';
import { scheduleStatusSchema } from '../status-filter.schemas';

const day = [
  { id: 'a', status: 'scheduled' as const },
  { id: 'b', status: 'confirmed' as const },
  { id: 'c', status: 'cancelled_by_admin' as const },
  { id: 'd', status: 'cancelled_by_teacher' as const },
  { id: 'e', status: 'completed' as const },
  { id: 'f', status: 'scheduled' as const },
  { id: 'g', status: 'rescheduled' as const },
];

describe('the schedule status filter', () => {
  it('counts every tab from the whole day; held and moved lessons count only under all', () => {
    expect(scheduleStatusCounts(day)).toEqual({
      all: 7,
      scheduled: 2,
      confirmed: 1,
      cancelled: 2,
    });
  });

  it('counts an empty day as zero everywhere', () => {
    expect(scheduleStatusCounts([])).toEqual({ all: 0, scheduled: 0, confirmed: 0, cancelled: 0 });
  });

  it('keeps only the tab’s lessons in their order, and all keeps a copy of the day', () => {
    expect(byScheduleStatus(day, 'scheduled').map((l) => l.id)).toEqual(['a', 'f']);
    expect(byScheduleStatus(day, 'confirmed').map((l) => l.id)).toEqual(['b']);
    expect(byScheduleStatus(day, 'cancelled').map((l) => l.id)).toEqual(['c', 'd']);
    const all = byScheduleStatus(day, 'all');
    expect(all).toEqual(day);
    expect(all).not.toBe(day);
  });

  it('parses a known tab and refuses an unknown one', () => {
    expect(scheduleStatusSchema.parse('cancelled')).toBe('cancelled');
    expect(scheduleStatusSchema.safeParse('completed').success).toBe(false);
  });
});
