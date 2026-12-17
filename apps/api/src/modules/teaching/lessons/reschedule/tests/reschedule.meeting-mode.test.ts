import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readerOf } from '@/common/settings/settings.fakes';
import type { ConflictChecker } from '@/modules/teaching/scheduling/conflicts/conflict-checker';
import { ruleRow } from '@/modules/teaching/scheduling/scheduling.fakes';
import type { ScheduleRepo } from '@/modules/teaching/scheduling/schedule.repo';
import type { TeachersRepo } from '@/modules/people/teachers/teachers.repo';
import { ADMIN, appliedChange, fakeStore, LESSON_ID, lessonRow, OTHER_TEACHER_ID } from '@/modules/teaching/lessons/lessons.fakes';
import { LessonsSettings } from '@/modules/teaching/lessons/lessons.settings';
import { RescheduleOneService } from '@/modules/teaching/lessons/reschedule/reschedule-one.service';
import { RescheduleRuleService } from '@/modules/teaching/lessons/reschedule/reschedule-rule.service';
import { RulePlanner } from '@/modules/teaching/lessons/reschedule/rule-planner';

// A moved lesson's confirmation names the stored link of the NEW lesson whatever its teacher's
// meeting mode: families keep the Meet link on a platform lesson (docs/71 Part 3).

const teachers = { get: vi.fn() };
const checker = { check: vi.fn() };
const rules = { rule: vi.fn() };
const SUB_LINK = 'https://meet.google.com/sub-code-xyz';

describe('reschedule — the confirmation names the new lesson’s stored link', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.useFakeTimers({ now: new Date('2026-10-02T10:00:00Z') });
    checker.check.mockResolvedValue([]);
    rules.rule.mockResolvedValue(ruleRow());
    teachers.get.mockResolvedValue({ id: OTHER_TEACHER_ID, meeting_link: SUB_LINK });
  });
  afterEach(() => vi.useRealTimers());

  it('one lesson, same teacher: the confirmation names the fixed link the row keeps', async () => {
    const { store, writer } = fakeStore(lessonRow());
    const service = new RescheduleOneService(store, teachers as unknown as TeachersRepo, checker as unknown as ConflictChecker);
    await service.reschedule({ lessonId: LESSON_ID, body: { scope: 'one', startsAt: '2026-10-05T17:00:00+03:00' }, actor: ADMIN });
    const change = appliedChange(writer);
    expect(change?.messages[0]).toMatchObject({
      template_key: 'booking_confirmation',
      template_params: { button: 'abrar' },
    });
    expect(change?.lessons[0]?.meeting_link).toBe('https://meet.jit.si/abrar');
  });

  it('one lesson moved to a substitute: the confirmation names the substitute’s link', async () => {
    const { store, writer } = fakeStore(lessonRow());
    const service = new RescheduleOneService(store, teachers as unknown as TeachersRepo, checker as unknown as ConflictChecker);
    const body = { scope: 'one' as const, startsAt: '2026-10-05T17:00:00+03:00', teacherId: OTHER_TEACHER_ID };
    await service.reschedule({ lessonId: LESSON_ID, body, actor: ADMIN });
    expect(appliedChange(writer)?.messages[0]?.template_key).toBe('booking_confirmation_meet');
  });

  it('the whole rule moved to a substitute: the substitute’s Meet link', async () => {
    const { store, writer } = fakeStore(lessonRow());
    const planner = new RulePlanner(rules as unknown as ScheduleRepo, teachers as unknown as TeachersRepo, readerOf(LessonsSettings, { booking_horizon_weeks: 2 }));
    const service = new RescheduleRuleService(store, planner, checker as unknown as ConflictChecker);
    const newRule = { teacherId: OTHER_TEACHER_ID, byday: [1, 3], startTimeLocal: '18:30', tz: 'Asia/Riyadh', durationMin: 60 as const, startsOn: '2026-10-12' };
    await service.reschedule({ lessonId: LESSON_ID, body: { scope: 'rule', newRule }, actor: ADMIN });
    expect(appliedChange(writer)?.messages[0]).toMatchObject({
      template_key: 'booking_confirmation_meet',
      template_params: { button: 'sub-code-xyz' },
    });
    expect(appliedChange(writer)?.lessons[0]?.meeting_link).toBe(SUB_LINK);
  });
});
