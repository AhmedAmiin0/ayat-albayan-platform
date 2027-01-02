import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readerOf } from '@/common/settings/settings.fakes';
import type { TeacherFit } from '@/modules/people/teachers/fit';
import {
  aFitNobodyChose,
  aManForAGirl,
  REFUSED,
} from '@/modules/people/teachers/fit/testing/teacher-fit.fakes';
import type { TeachersRepo } from '@/modules/people/teachers/teachers.repo';
import {
  ADMIN,
  fakeStore,
  LESSON_ID,
  lessonRow,
  OTHER_TEACHER_ID,
  STUDENT_ID,
  TEACHER_ID,
} from '@/modules/teaching/lessons/lessons.fakes';
import { LessonsSettings } from '@/modules/teaching/lessons/lessons.settings';
import type { ConflictChecker } from '@/modules/teaching/scheduling/conflicts/conflict-checker';
import type { ScheduleRepo } from '@/modules/teaching/scheduling/schedule.repo';
import { ruleRow } from '@/modules/teaching/scheduling/scheduling.fakes';
import { RescheduleOneService } from '@/modules/teaching/lessons/reschedule/reschedule-one.service';
import { RescheduleRuleService } from '@/modules/teaching/lessons/reschedule/reschedule-rule.service';
import { body, timeSetup } from '@/modules/teaching/lessons/time-edit/time-edit.fakes';
import { RulePlanner } from '@/modules/teaching/lessons/reschedule/rule-planner';

const teachers = { get: vi.fn() } as unknown as TeachersRepo;
const checker = { check: vi.fn(() => Promise.resolve([])) } as unknown as ConflictChecker;
const rules = { rule: vi.fn(() => Promise.resolve(ruleRow())) } as unknown as ScheduleRepo;
const STARTS_AT = '2026-10-05T17:00:00+03:00';
const NEW_RULE = {
  ...{ byday: [1, 3], startTimeLocal: '18:30', tz: 'Asia/Riyadh' },
  ...{ durationMin: 60 as const, startsOn: '2026-10-12' },
};

function setup(fit: TeacherFit, lesson = lessonRow()) {
  vi.mocked(teachers.get).mockImplementation(async (id) => ({ id, meeting_link: null }) as never);
  const deps = fakeStore(lesson);
  const one = new RescheduleOneService(deps.store, teachers, checker, fit);
  const planner = new RulePlanner(rules, teachers, readerOf(LessonsSettings), fit);
  const series = new RescheduleRuleService(deps.store, planner, checker);
  deps.queries.openOfRule.mockResolvedValue([]);
  const by = { lessonId: LESSON_ID, actor: ADMIN };
  return {
    ...deps,
    one: (teacherId?: string) =>
      one.reschedule({ ...by, body: { scope: 'one', startsAt: STARTS_AT, teacherId } }),
    series: (teacherId: string) =>
      series.reschedule({ ...by, body: { scope: 'rule', newRule: { ...NEW_RULE, teacherId } } }),
  };
}

describe('moving a lesson never gives a girl a man (R-OPEN)', () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date('2026-10-02T10:00:00Z') }));
  afterEach(() => vi.useRealTimers());

  it('refuses a substitute who is a man, for one lesson and for the series', async () => {
    const t = setup(aManForAGirl(OTHER_TEACHER_ID, [STUDENT_ID]));
    await expect(t.one(OTHER_TEACHER_ID)).rejects.toMatchObject(REFUSED);
    await expect(t.series(OTHER_TEACHER_ID)).rejects.toMatchObject(REFUSED);
    expect(t.writer.apply).not.toHaveBeenCalled();
  });

  it('saves the substitute while nobody turned the rule on', async () => {
    const t = setup(aManForAGirl(OTHER_TEACHER_ID, [STUDENT_ID], aFitNobodyChose));
    await expect(t.one(OTHER_TEACHER_ID)).resolves.toBeDefined();
    await expect(t.series(OTHER_TEACHER_ID)).resolves.toBeDefined();
    expect(t.writer.apply).toHaveBeenCalledTimes(2);
  });

  it('asks nothing when the teacher stays: the lesson itself is the pair, even his last one', async () => {
    const t = setup(aManForAGirl(TEACHER_ID, [STUDENT_ID]));
    await expect(t.one()).resolves.toBeDefined();
    await expect(t.series(TEACHER_ID)).resolves.toBeDefined();
    expect(t.writer.apply).toHaveBeenCalledTimes(2);
  });

  it('the day her own teacher is back is no new pair, another man still is', async () => {
    const away = { teacher_id: OTHER_TEACHER_ID, stand_in_for: TEACHER_ID };
    const back = setup(aManForAGirl(TEACHER_ID, [STUDENT_ID]), lessonRow(away));
    await expect(back.one(TEACHER_ID)).resolves.toBeDefined();
    const third = '00000000-0000-4000-8000-0000000000bc';
    const t = setup(aManForAGirl(third, [STUDENT_ID]), lessonRow(away));
    await expect(t.one(third)).rejects.toMatchObject(REFUSED);
  });

  it('a new time for a lesson in its place is saved with the teacher it has', async () => {
    const { run, writer } = timeSetup();
    await run(body());
    expect(writer.retime).toHaveBeenCalledTimes(1);
  });
});
