import { beforeEach, describe, expect, it, vi } from 'vitest';
import { aFit } from '@/modules/people/teachers/fit/testing/teacher-fit.fakes';
import type { TeachersRepo } from '@/modules/people/teachers/teachers.repo';
import {
  ADMIN,
  appliedChange,
  fakeStore,
  LESSON_ID,
  lessonRow,
  OTHER_TEACHER_ID,
  STUDENT_ID,
  TEACHER_ID,
} from '@/modules/teaching/lessons/lessons.fakes';
import { RescheduleOneService } from '@/modules/teaching/lessons/reschedule/reschedule-one.service';
import type { LessonRow } from '@/modules/teaching/lessons/store/lesson-row';
import type { ConflictChecker } from '@/modules/teaching/scheduling/conflicts/conflict-checker';

// OTHER_TEACHER_ID holds a lesson of TEACHER_ID; the office changes its mind (docs/83 §5.4).
const SAME = '2026-10-04T17:00:00+03:00';
const LATER = '2026-10-04T18:00:00+03:00';
const COURSE = 'https://meet.jit.si/course';
const OWN = 'https://meet.jit.si/student';
const FIXED = 'https://meet.jit.si/teacher';
const STAND_IN = 'https://meet.jit.si/stand-in';

const checker = { check: vi.fn(async () => []) } as unknown as ConflictChecker;
const get = vi.fn();
const teachers = { get } as unknown as TeachersRepo;

const student = (id: string, meeting_link_override: string | null) => ({
  ...{ student_id: id, attendance: null, chargeable: true },
  student: { id, code: null, name: id, tz: 'Asia/Riyadh', meeting_link_override },
});
const rule = (meeting_link: string | null) => ({ byday: [0], meeting_link });

async function linkAfter(over: Partial<LessonRow>, to = TEACHER_ID, startsAt = SAME) {
  const held = { teacher_id: OTHER_TEACHER_ID, stand_in_for: TEACHER_ID, meeting_link: STAND_IN };
  const { store, writer } = fakeStore(lessonRow({ ...held, ...over }));
  const body = { scope: 'one' as const, startsAt, teacherId: to };
  await new RescheduleOneService(store, teachers, checker, aFit()).reschedule({
    ...{ lessonId: LESSON_ID, actor: ADMIN, standIn: true },
    body,
  });
  return appliedChange(writer)?.lessons[0]?.meeting_link;
}

describe('RescheduleOneService: the link of a lesson given back to its own teacher', () => {
  beforeEach(() => {
    get.mockReset().mockImplementation(async (id: string) => ({ id, meeting_link: FIXED }));
  });

  it('is the course’s own link again', async () => {
    const lesson_students = [student(STUDENT_ID, OWN)];
    expect(await linkAfter({ rule: rule(COURSE), lesson_students })).toBe(COURSE);
  });

  it('else the link of its only student, else the teacher’s', async () => {
    const one = [student(STUDENT_ID, OWN)];
    expect(await linkAfter({ rule: rule(null), lesson_students: one })).toBe(OWN);
    const two = [...one, student('00000000-0000-4000-8000-0000000000c2', null)];
    expect(await linkAfter({ rule: rule(null), lesson_students: two })).toBe(FIXED);
    expect(await linkAfter({ rule: null, rule_id: null })).toBe(FIXED);
  });

  it('is the course’s also at another hour', async () => {
    expect(await linkAfter({ rule: rule(COURSE) }, TEACHER_ID, LATER)).toBe(COURSE);
  });

  it('a third teacher brings her own link, whatever the course has', async () => {
    const third = '00000000-0000-4000-8000-0000000000bc';
    expect(await linkAfter({ rule: rule(COURSE) }, third)).toBe(FIXED);
  });
});
