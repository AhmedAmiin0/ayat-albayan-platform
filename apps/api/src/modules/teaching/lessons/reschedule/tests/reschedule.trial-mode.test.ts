import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readerOf } from '@/common/settings/settings.fakes';
import type { ConflictChecker } from '@/modules/teaching/scheduling/conflicts/conflict-checker';
import { ruleRow } from '@/modules/teaching/scheduling/scheduling.fakes';
import type { ScheduleRepo } from '@/modules/teaching/scheduling/schedule.repo';
import type { TeachersRepo } from '@/modules/people/teachers/teachers.repo';
import {
  ADMIN,
  fakeStore,
  LESSON_ID,
  lessonRow,
  OTHER_TEACHER_ID,
  TEACHER_ID,
} from '@/modules/teaching/lessons/lessons.fakes';
import { LessonsSettings } from '@/modules/teaching/lessons/lessons.settings';
import { RescheduleOneService } from '@/modules/teaching/lessons/reschedule/reschedule-one.service';
import { RescheduleRuleService } from '@/modules/teaching/lessons/reschedule/reschedule-rule.service';
import { RulePlanner } from '@/modules/teaching/lessons/reschedule/rule-planner';
import { aFit } from '@/modules/people/teachers/fit/testing/teacher-fit.fakes';

// A moved trial keeps its rule, so its confirmation asks meetingLinkAuto with the trial package.
const teachers = { get: vi.fn() };
const checker = { check: vi.fn() };
const rules = { rule: vi.fn() };
const trialRow = () => lessonRow({ rule: { byday: [0], package: 'trial' } });

describe('reschedule — the confirmation of a trial follows its package', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.useFakeTimers({ now: new Date('2026-10-02T10:00:00Z') });
    checker.check.mockResolvedValue([]);
    teachers.get.mockResolvedValue({ id: OTHER_TEACHER_ID, meeting_link: null });
  });
  afterEach(() => vi.useRealTimers());

  it('one lesson: the trial package goes with the teacher', async () => {
    const { store, queries } = fakeStore(trialRow());
    const deps = teachers as unknown as TeachersRepo;
    const conflicts = checker as unknown as ConflictChecker;
    const service = new RescheduleOneService(store, deps, conflicts, aFit());
    const reschedule = { scope: 'one' as const, startsAt: '2026-10-05T17:00:00+03:00' };
    await service.reschedule({ lessonId: LESSON_ID, body: reschedule, actor: ADMIN });
    expect(queries.meetingLinkAuto).toHaveBeenCalledWith({ teacherId: TEACHER_ID, pkg: 'trial' });
  });

  it("the whole rule: the new rule's package goes with the new teacher", async () => {
    rules.rule.mockResolvedValue(ruleRow({ package: 'trial' }));
    const { store, queries } = fakeStore(trialRow());
    const settings = readerOf(LessonsSettings, { booking_horizon_weeks: 2 });
    const repos = {
      rules: rules as unknown as ScheduleRepo,
      teachers: teachers as unknown as TeachersRepo,
    };
    const planner = new RulePlanner(repos.rules, repos.teachers, settings, aFit());
    const service = new RescheduleRuleService(
      store,
      planner,
      checker as unknown as ConflictChecker,
    );
    const newRule = {
      teacherId: OTHER_TEACHER_ID,
      byday: [1],
      startTimeLocal: '18:30',
      tz: 'Asia/Riyadh',
      durationMin: 60 as const,
      startsOn: '2026-10-12',
    };
    await service.reschedule({
      lessonId: LESSON_ID,
      body: { scope: 'rule', newRule },
      actor: ADMIN,
    });
    const pkg = 'trial';
    expect(queries.meetingLinkAuto).toHaveBeenCalledWith({ teacherId: OTHER_TEACHER_ID, pkg });
  });
});
