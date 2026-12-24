import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readerOf } from '@/common/settings/settings.fakes';
import type { SlotsQuery } from '@ab/schedule';
import { fakeContext, IDS } from '@/modules/teaching/booking/booking.fakes';
import type { BookingRepo } from '@/modules/teaching/booking/core/booking.repo';
import { BookingSettings } from '@/modules/teaching/booking/booking.settings';
import { SlotsService } from '@/modules/teaching/booking/plan/slots.service';

// The course's own lessons move, so the grid shows their time free. Read on 1 Aug, the 4 Oct
// window is past the 5-week horizon: its rules' occurrences are projected, not lessons yet.
const NOW = new Date('2026-08-01T00:00:00Z');
const SUB = '00000000-0000-4000-8000-000000000001';
const query = (over: Partial<SlotsQuery> = {}): SlotsQuery => ({
  teacherId: IDS.teacher,
  from: '2026-10-04T00:00:00Z',
  to: '2026-10-05T00:00:00Z',
  durationMin: 45,
  stepMin: 60,
  studentIds: [IDS.s1],
  ...over,
});

describe('SlotsService — excludeCourse', () => {
  beforeEach(() => vi.useFakeTimers({ now: NOW, toFake: ['Date'] }));
  afterEach(() => vi.useRealTimers());

  it('the course’s lessons are not busy, teacher or student side; other lessons still are', async () => {
    const deps = fakeContext();
    const service = new SlotsService(deps.queries as unknown as BookingRepo, deps.context, readerOf(BookingSettings, { teachers_always_available: false }));
    const at = (h: number) => ({ starts_at: new Date(`2026-10-04T${h}:00:00Z`), ends_at: new Date(`2026-10-04T${h}:45:00Z`) });
    deps.availability.listBusyLessons.mockResolvedValue([{ id: 'e9999999-9999-4999-8999-999999999995', ...at(14) }]);
    deps.busy.studentLessons.mockResolvedValue([
      { id: 'e9999999-9999-4999-8999-999999999995', student_id: IDS.s1, ...at(14) },
      { id: 'e9999999-9999-4999-8999-999999999994', student_id: IDS.s1, ...at(16) },
    ]);
    const moved = { ruleIds: ['r1'], lessonIds: ['e9999999-9999-4999-8999-999999999995'] };
    deps.busy.courseLessons.mockResolvedValue(moved);
    const blocked = async (over: Partial<SlotsQuery>) =>
      (await service.slots(query(over))).slots.filter((s) => s.conflicts.length > 0).map((s) => s.starts_at.slice(11, 16));
    expect(await blocked({})).toEqual(['14:00', '16:00']);
    expect(deps.busy.courseLessons).not.toHaveBeenCalled();
    const projected = (excludeRuleIds: string[]) => expect.objectContaining({ excludeRuleIds });
    expect(deps.projection.busy).toHaveBeenLastCalledWith(projected([]));
    expect(await blocked({ excludeCourse: SUB })).toEqual(['16:00']);
    expect(deps.busy.courseLessons).toHaveBeenCalledWith(expect.objectContaining({ subscriptionId: SUB, studentIds: [IDS.s1] }));
    expect(deps.projection.busy).toHaveBeenLastCalledWith(projected(['r1']));
  });

  it('a rule occurrence not generated yet (past the horizon) is busy, as at booking', async () => {
    const deps = fakeContext();
    const settings = readerOf(BookingSettings, { teachers_always_available: false });
    const queries = deps.queries as unknown as BookingRepo;
    const service = new SlotsService(queries, deps.context, settings);
    const at = { starts_at: new Date('2026-10-04T15:00:00Z'), ends_at: new Date('2026-10-04T15:45:00Z') };
    const rule = { id: 'f1000000-0000-4000-8000-000000000001', ...at };
    deps.projection.busy.mockResolvedValue({ teacher: [rule], students: [] });
    const slots = (await service.slots(query())).slots.filter((s) => s.conflicts.length > 0);
    expect(slots.map((s) => [s.starts_at.slice(11, 16), s.conflicts.map((c) => c.kind)])).toEqual([['15:00', ['teacher_busy']]]);
    const span = { from: new Date('2026-10-04T00:00:00Z'), to: new Date('2026-10-05T00:00:00Z') };
    const who = { teacherId: IDS.teacher, studentIds: [IDS.s1] };
    expect(deps.projection.busy).toHaveBeenCalledWith({
      ...who,
      span,
      excludeRuleIds: [],
      seatsOnly: false,
    });
  });
});
