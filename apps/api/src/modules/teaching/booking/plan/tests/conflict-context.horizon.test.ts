import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeContext, IDS, NOW } from '@/modules/teaching/booking/booking.fakes';

// The seeded 5-week horizon from Thu 1 Oct 2026: every occurrence up to ~3 Nov is a lesson already.

const DAY = 86_400_000;
const load = (to: string) => {
  const deps = fakeContext();
  const q = { teacherId: IDS.teacher, studentIds: [IDS.s1], from: NOW, to: new Date(to) };
  return { deps, run: () => deps.context.load(q) };
};

describe('ConflictContext: the rule projection only past the generation horizon', () => {
  beforeEach(() => vi.useFakeTimers({ now: NOW, toFake: ['Date'] }));
  afterEach(() => vi.useRealTimers());

  it('inside the horizon (less two days of job slack) only a group course may still be unwritten', async () => {
    const inside = load(new Date(NOW.getTime() + 33 * DAY).toISOString());
    const hour = { id: 'g1', starts_at: new Date('2026-10-20T14:00:00Z'), ends_at: NOW };
    inside.deps.projection.busy.mockResolvedValue({ teacher: [hour], students: [] });
    expect((await inside.run()).teacherLessons).toEqual([hour]);
    const asked = inside.deps.projection.busy.mock.calls.map(([q]) => q);
    expect(asked).toEqual([expect.objectContaining({ seatsOnly: true, teacherId: IDS.teacher })]);
  });

  it('a window ending past it reads the occurrences its rules will still generate', async () => {
    const later = load(new Date(NOW.getTime() + 33 * DAY + 1).toISOString());
    const lesson = { id: 'p1', starts_at: new Date('2026-11-20T14:00:00Z'), ends_at: NOW };
    later.deps.projection.busy.mockResolvedValue({ teacher: [lesson], students: [] });
    expect((await later.run()).teacherLessons).toEqual([lesson]);
    const asked = later.deps.projection.busy.mock.calls.map(([q]) => q);
    expect(asked).toEqual([expect.objectContaining({ seatsOnly: false })]);
  });
});
