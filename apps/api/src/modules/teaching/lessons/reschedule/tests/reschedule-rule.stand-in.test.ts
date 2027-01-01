import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readerOf } from '@/common/settings/settings.fakes';
import { aFit } from '@/modules/people/teachers/fit/testing/teacher-fit.fakes';
import type { TeachersRepo } from '@/modules/people/teachers/teachers.repo';
import {
  ADMIN,
  appliedChange,
  fakeStore,
  LESSON_ID,
  lessonRow,
  OTHER_TEACHER_ID,
  TEACHER_ID,
} from '@/modules/teaching/lessons/lessons.fakes';
import { LessonsSettings } from '@/modules/teaching/lessons/lessons.settings';
import { RescheduleRuleService } from '@/modules/teaching/lessons/reschedule/reschedule-rule.service';
import { RulePlanner } from '@/modules/teaching/lessons/reschedule/rule-planner';
import type { ConflictChecker } from '@/modules/teaching/scheduling/conflicts/conflict-checker';
import type { ScheduleRepo } from '@/modules/teaching/scheduling/schedule.repo';
import { ruleRow } from '@/modules/teaching/scheduling/scheduling.fakes';

// The rule is TEACHER_ID's; one of its lessons is held by OTHER_TEACHER_ID (docs/83 §5.4).
const THIRD_TEACHER = '00000000-0000-4000-8000-0000000000bc';
const OWN_LINK = 'https://meet.jit.si/abrar';
const NAMED_LINK = 'https://meet.jit.si/named';
const HELD = lessonRow({ teacher_id: OTHER_TEACHER_ID, stand_in_for: TEACHER_ID });
const NEW_RULE = {
  byday: [1, 3],
  startTimeLocal: '18:30',
  tz: 'Asia/Riyadh',
  durationMin: 60 as const,
  startsOn: '2026-10-12',
};

const rules = { rule: vi.fn() };
const teachers = { get: vi.fn() };
const checker = { check: vi.fn() };

async function moveSeries(teacherId: string, row = HELD) {
  const { store, writer } = fakeStore(row);
  const planner = new RulePlanner(
    rules as unknown as ScheduleRepo,
    teachers as unknown as TeachersRepo,
    readerOf(LessonsSettings, { booking_horizon_weeks: 2 }),
    aFit(),
  );
  const service = new RescheduleRuleService(store, planner, checker as unknown as ConflictChecker);
  const body = { scope: 'rule' as const, newRule: { ...NEW_RULE, teacherId } };
  await service.reschedule({ lessonId: LESSON_ID, body, actor: ADMIN });
  return appliedChange(writer);
}

/** What the new series says of its teacher: the rule, its first lesson and the clash check. */
const seriesOf = (teacher_id: string, meeting_link: string) => {
  expect(checker.check).toHaveBeenCalledWith(expect.objectContaining({ teacherId: teacher_id }));
  return expect.objectContaining({
    new_rule: expect.objectContaining({ teacher_id }),
    lessons: expect.arrayContaining([expect.objectContaining({ teacher_id, meeting_link })]),
  });
};

describe('the series, moved from a lesson that a stand-in holds (docs/83 §5.4)', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.useFakeTimers({ now: new Date('2026-10-02T10:00:00Z') });
    rules.rule.mockResolvedValue(ruleRow());
    checker.check.mockResolvedValue([]);
    teachers.get.mockResolvedValue({ id: 'any', meeting_link: NAMED_LINK });
  });
  afterEach(() => vi.useRealTimers());

  it('stays with its own teacher when the present one is named, as the clients send her', async () => {
    const change = await moveSeries(OTHER_TEACHER_ID);
    expect(change).toEqual(seriesOf(TEACHER_ID, OWN_LINK));
    expect(teachers.get).not.toHaveBeenCalled();
  });

  it('reads the named id whatever its letters', async () => {
    const change = await moveSeries(OTHER_TEACHER_ID.toUpperCase());
    expect(change).toEqual(seriesOf(TEACHER_ID, OWN_LINK));
  });

  it('goes to a third teacher who was named on purpose', async () => {
    const change = await moveSeries(THIRD_TEACHER);
    expect(change).toEqual(seriesOf(THIRD_TEACHER, NAMED_LINK));
  });

  it('of a lesson nobody stands in for, goes to the teacher the request names', async () => {
    const plain = lessonRow({ teacher_id: OTHER_TEACHER_ID });
    const change = await moveSeries(OTHER_TEACHER_ID, plain);
    expect(change).toEqual(seriesOf(OTHER_TEACHER_ID, NAMED_LINK));
  });
});
