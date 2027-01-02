import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ScheduleChange } from '@/common/infra/events/lesson-events';
import { readerOf } from '@/common/settings/settings.fakes';
import { aFit } from '@/modules/people/teachers/fit/testing/teacher-fit.fakes';
import type { TeachersRepo } from '@/modules/people/teachers/teachers.repo';
import {
  ADMIN,
  fakeStore,
  LESSON_ID,
  OTHER_TEACHER_ID,
  TEACHER_ID,
} from '@/modules/teaching/lessons/lessons.fakes';
import { LessonsSettings } from '@/modules/teaching/lessons/lessons.settings';
import { RescheduleRuleService } from '@/modules/teaching/lessons/reschedule/reschedule-rule.service';
import { RulePlanner } from '@/modules/teaching/lessons/reschedule/rule-planner';
import type { ConflictChecker } from '@/modules/teaching/scheduling/conflicts/conflict-checker';
import type { ScheduleRepo } from '@/modules/teaching/scheduling/schedule.repo';
import { ruleRow } from '@/modules/teaching/scheduling/scheduling.fakes';

const NEW_RULE = {
  teacherId: TEACHER_ID,
  byday: [1, 3],
  startTimeLocal: '18:30',
  tz: 'Asia/Riyadh',
  durationMin: 60 as const,
  startsOn: '2026-10-12',
};
const row = (id: string, day: string, standInFor: string | null = null) => ({
  id,
  status: 'scheduled' as const,
  starts_at: `2026-10-${day}T14:00:00+00:00`,
  teacher_id: standInFor ? OTHER_TEACHER_ID : TEACHER_ID,
  stand_in_for: standInFor,
});
/** The regular teacher's own, then two that another teacher holds for them. */
const MOVED = [row('own', '06'), row('held-1', '13', TEACHER_ID), row('held-2', '20', TEACHER_ID)];

function setup(moved: ReturnType<typeof row>[], teacherId = TEACHER_ID) {
  const deps = fakeStore();
  deps.queries.openOfRule.mockResolvedValue(moved);
  const heard = vi.fn(async (_change: ScheduleChange) => undefined);
  deps.events.onScheduleChange(heard);
  const planner = new RulePlanner(
    { rule: async () => ruleRow() } as unknown as ScheduleRepo,
    { get: async () => ({ id: teacherId, meeting_link: null }) } as unknown as TeachersRepo,
    readerOf(LessonsSettings, { booking_horizon_weeks: 2 }),
    aFit(),
  );
  const checker = { check: async () => [] } as unknown as ConflictChecker;
  const service = new RescheduleRuleService(deps.store, planner, checker);
  const move = (startsOn = NEW_RULE.startsOn) => {
    const body = { scope: 'rule' as const, newRule: { ...NEW_RULE, teacherId, startsOn } };
    return service.reschedule({ lessonId: LESSON_ID, body, actor: ADMIN });
  };
  const off = () =>
    heard.mock.calls.flatMap(([change]) =>
      change.kind === 'lesson_cancelled' ? [[change.lessonId, change.audience]] : [],
    );
  return { ...deps, heard, move, off };
}

describe('a series move that takes a stand-in’s lesson (docs/83 §5.7)', () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date('2026-10-02T10:00:00Z'), toFake: ['Date'] }));
  afterEach(() => vi.useRealTimers());

  it('tells the stand-in once, for their first lesson; the teacher and the family the move', async () => {
    const s = setup(MOVED);
    const first = await s.move();
    expect(s.heard.mock.calls.map(([change]) => change.kind)).toEqual([
      'lesson_rescheduled',
      'lesson_cancelled',
    ]);
    expect(s.heard.mock.calls[0]?.[0]).toMatchObject({ lessonId: first });
    expect(s.off()).toEqual([['held-1', 'teacher']]);
  });

  it('a new teacher for the series: the regular teacher loses it too', async () => {
    const s = setup(MOVED, '00000000-0000-4000-8000-0000000000b9');
    await s.move();
    expect(s.off()).toEqual([
      ['own', 'teacher'],
      ['held-1', 'teacher'],
    ]);
  });

  it('a lesson of the stand-in that has begun is passed over for the next one', async () => {
    vi.setSystemTime(new Date('2026-10-13T14:10:00Z'));
    const s = setup(MOVED);
    await s.move('2026-10-19');
    expect(s.off()).toEqual([['held-2', 'teacher']]);
  });

  it('nobody stands in: the one notice of before', async () => {
    const s = setup([row('own', '06')]);
    await s.move();
    expect(s.heard).toHaveBeenCalledOnce();
  });

  it('a lost race writes nothing and tells nobody', async () => {
    const s = setup(MOVED);
    s.writer.apply.mockRejectedValueOnce(new Error('lost'));
    await expect(s.move()).rejects.toThrow('lost');
    expect(s.heard).not.toHaveBeenCalled();
  });
});
