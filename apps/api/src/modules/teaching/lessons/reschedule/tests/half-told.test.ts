import { describe, expect, it, vi } from 'vitest';
import { aFit } from '@/modules/people/teachers/fit/testing/teacher-fit.fakes';
import type { TeachersRepo } from '@/modules/people/teachers/teachers.repo';
import type { ConflictChecker } from '@/modules/teaching/scheduling/conflicts/conflict-checker';
import {
  ADMIN,
  fakeStore,
  halfToldLesson,
  LESSON_ID,
  TEACHER,
  TEACHER_ID,
} from '@/modules/teaching/lessons/lessons.fakes';
import { LessonProposeService } from '@/modules/teaching/lessons/proposals/lesson-proposals.service';
import type { LessonProposalRepo } from '@/modules/teaching/lessons/proposals/lesson-proposals.repo';
import { RescheduleOneService } from '@/modules/teaching/lessons/reschedule/reschedule-one.service';
import { RescheduleRuleService } from '@/modules/teaching/lessons/reschedule/reschedule-rule.service';
import type { RulePlanner } from '@/modules/teaching/lessons/reschedule/rule-planner';
import type { LessonAccess } from '@/modules/teaching/lessons/store/lesson-access';
import { body, timeSetup } from '@/modules/teaching/lessons/time-edit/time-edit.fakes';

// A lesson of two families that holds the sent report of one child stays where it is: the same
// answers as for a lesson its first report closed.
const REFUSED = { status: 409, response: { code: 'invalid_transition', event: 'reschedule' } };
const checker = { check: vi.fn(async () => []) } as unknown as ConflictChecker;
const access = { assertCanTouch: vi.fn() } as unknown as LessonAccess;
const LATER = '2099-10-05T14:00:00.000Z';

describe('a lesson that already holds a sent report is not moved', () => {
  it('one lesson (a teacher’s move and an approved proposal go this way too)', async () => {
    const deps = fakeStore(halfToldLesson());
    const teachers = {} as unknown as TeachersRepo;
    const service = new RescheduleOneService(deps.store, teachers, checker, aFit());
    const move = { scope: 'one' as const, startsAt: LATER };
    const moved = service.reschedule({ lessonId: LESSON_ID, body: move, actor: ADMIN });
    await expect(moved).rejects.toMatchObject(REFUSED);
    expect(deps.writer.apply).not.toHaveBeenCalled();
  });

  it('the whole rule, tapped on this lesson', async () => {
    const deps = fakeStore(halfToldLesson());
    const planner = { plan: vi.fn() };
    const service = new RescheduleRuleService(
      deps.store,
      planner as unknown as RulePlanner,
      checker,
    );
    const newRule = {
      teacherId: TEACHER_ID,
      byday: [1],
      startTimeLocal: '17:00',
      durationMin: 45 as const,
      tz: 'Asia/Riyadh',
      startsOn: '2099-10-05',
    };
    const moved = service.reschedule({
      lessonId: LESSON_ID,
      body: { scope: 'rule', newRule },
      actor: ADMIN,
    });
    await expect(moved).rejects.toMatchObject(REFUSED);
    expect(planner.plan).not.toHaveBeenCalled();
  });

  it('a new time the teacher proposes', async () => {
    const proposals = { create: vi.fn() };
    const { store } = fakeStore(halfToldLesson());
    const repo = proposals as unknown as LessonProposalRepo;
    const asked = new LessonProposeService(repo, store, access).propose({
      lessonId: LESSON_ID,
      body: { startsAt: LATER },
      actor: TEACHER,
    });
    await expect(asked).rejects.toMatchObject(REFUSED);
    expect(proposals.create).not.toHaveBeenCalled();
  });

  it('its time in place: 409 time_edit_not_allowed', async () => {
    const { run, writer } = timeSetup(halfToldLesson());
    await expect(run(body())).rejects.toMatchObject({
      status: 409,
      response: { code: 'time_edit_not_allowed' },
    });
    expect(writer.retime).not.toHaveBeenCalled();
  });
});
