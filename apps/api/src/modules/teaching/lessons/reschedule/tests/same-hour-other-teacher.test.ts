import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import type { AvailabilityRepo } from '@/modules/people/teachers/availability/availability.repo';
import { aFit } from '@/modules/people/teachers/fit/testing/teacher-fit.fakes';
import type { TeachersRepo } from '@/modules/people/teachers/teachers.repo';
import {
  ADMIN,
  appliedChange,
  fakeStore,
  LESSON_ID,
  lessonRow,
  OTHER_TEACHER_ID,
  RULE_ID,
  STUDENT_ID,
  TEACHER_ID,
} from '@/modules/teaching/lessons/lessons.fakes';
import { RescheduleOneService } from '@/modules/teaching/lessons/reschedule/reschedule-one.service';
import { BusyRepo } from '@/modules/teaching/scheduling/conflicts/busy.repo';
import { ConflictChecker } from '@/modules/teaching/scheduling/conflicts/conflict-checker';
import { RuleProjectionRepo } from '@/modules/teaching/scheduling/rules/rule-projection.repo';

// Sunday 2026-10-04, 17:00 to 17:45 in Riyadh: the lesson, and the hour its weekly rule makes.
const START = '2026-10-04T14:00:00.000Z';
const END = '2026-10-04T14:45:00.000Z';
const RULE = {
  id: RULE_ID,
  teacher_id: TEACHER_ID,
  byday: [0],
  start_time_local: '17:00',
  duration_min: 45,
  tz: 'Asia/Riyadh',
  starts_on: '2026-09-01',
  ends_on: null,
  schedule_rule_students: [{ student_id: STUDENT_ID }],
};
const booked = (id: string) => ({
  student_id: STUDENT_ID,
  lessons: { id, starts_at: START, ends_at: END, status: 'scheduled' },
});
const ALL_SUNDAY = [{ weekday: 0, start_time: '00:00', end_time: '24:00', tz: 'Asia/Riyadh' }];

interface World {
  /** What the student has at that hour. */
  lessons: ReturnType<typeof booked>[];
  /** The rule's own row of that date. */
  generated: { id: string; rule_id: string; local_date: string }[];
}
const HELD: World = {
  lessons: [booked(LESSON_ID)],
  generated: [{ id: LESSON_ID, rule_id: RULE_ID, local_date: '2026-10-04' }],
};

function setup({ lessons, generated }: World) {
  const busy = fakeDb({ lessons: [{ data: [] }], lesson_students: [{ data: lessons }] });
  const rules = fakeDb({
    schedule_rule_students: [{ data: [{ rule_id: RULE_ID }] }],
    schedule_rules: [{ data: [RULE] }],
    lessons: [{ data: generated }],
  });
  const availability = { bookableSlots: async () => ALL_SUNDAY, listTimeOff: async () => [] };
  const checker = new ConflictChecker(
    new BusyRepo(busy.db),
    availability as unknown as AvailabilityRepo,
    new RuleProjectionRepo(rules.db),
  );
  const teachers = { get: async () => ({ id: OTHER_TEACHER_ID, meeting_link: null }) };
  const deps = fakeStore(lessonRow({ starts_at: START, ends_at: END }));
  const people = teachers as unknown as TeachersRepo;
  const service = new RescheduleOneService(deps.store, people, checker, aFit());
  const move = () =>
    service.reschedule({
      lessonId: LESSON_ID,
      body: { scope: 'one', startsAt: START, teacherId: OTHER_TEACHER_ID },
      actor: ADMIN,
    });
  return { move, writer: deps.writer };
}

/** The real clash check, weekly rule included: only the rows of the database are made up. */
describe('one lesson, the same hour, another teacher (docs/83 §5.4)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-10-02T10:00:00Z') });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('the student is not busy with the very lesson that moves, nor with its weekly rule', async () => {
    const { move, writer } = setup(HELD);
    await move();
    expect(appliedChange(writer)?.lessons[0]).toMatchObject({
      teacher_id: OTHER_TEACHER_ID,
      starts_at: START,
      rescheduled_from_id: LESSON_ID,
    });
  });

  it('a second lesson of the student at that hour still refuses it', async () => {
    const { move, writer } = setup({ ...HELD, lessons: [booked(LESSON_ID), booked('other')] });
    await expect(move()).rejects.toMatchObject({
      status: 409,
      response: { conflicts: [{ kind: 'student_busy', lessonId: 'other' }] },
    });
    expect(writer.apply).not.toHaveBeenCalled();
  });

  it('a rule that has not made its lesson of that date still counts (control)', async () => {
    const { move } = setup({ ...HELD, generated: [] });
    await expect(move()).rejects.toMatchObject({
      response: { conflicts: [{ kind: 'student_busy', lessonId: RULE_ID }] },
    });
  });
});
