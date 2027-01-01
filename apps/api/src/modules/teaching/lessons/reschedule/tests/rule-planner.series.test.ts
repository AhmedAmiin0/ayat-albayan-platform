import { expect, it, vi } from 'vitest';
import { readerOf } from '@/common/settings/settings.fakes';
import type { TeachersRepo } from '@/modules/people/teachers/teachers.repo';
import { aFit } from '@/modules/people/teachers/fit/testing/teacher-fit.fakes';
import { lessonRow } from '@/modules/teaching/lessons/lessons.fakes';
import { LessonsSettings } from '@/modules/teaching/lessons/lessons.settings';
import { RulePlanner } from '@/modules/teaching/lessons/reschedule/rule-planner';
import type { ScheduleRepo } from '@/modules/teaching/scheduling/schedule.repo';
import { seatRuleRow, SERIES_ID, TEACHER_ID } from '@/modules/teaching/scheduling/scheduling.fakes';

const NEXT = {
  teacherId: TEACHER_ID,
  byday: [1, 3],
  startTimeLocal: '18:30',
  tz: 'Asia/Riyadh',
  durationMin: 60 as const,
  startsOn: '2026-10-12',
};

it('«this and the following» of a group lesson → 409 series_rule with the group: the new rule would hold nobody', async () => {
  const rules = { rule: vi.fn().mockResolvedValue(seatRuleRow()) } as unknown as ScheduleRepo;
  const settings = readerOf(LessonsSettings, { booking_horizon_weeks: 5 });
  const planner = new RulePlanner(rules, {} as TeachersRepo, settings, aFit());
  await expect(planner.plan(lessonRow(), NEXT)).rejects.toMatchObject({
    status: 409,
    response: { code: 'series_rule', series_id: SERIES_ID },
  });
});
