import { ForbiddenException, type HttpException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { AuthUser } from '@/common/auth/verify-token';
import { notFound } from '@/common/http/errors';
import type { LessonRoleService } from '@/modules/teaching/classroom/join/lesson-role.service';
import { LessonCallAccess } from '@/modules/teaching/classroom/live/lesson-call/lesson-call.access';
import type { LessonCallRepo } from '@/modules/teaching/classroom/live/lesson-call/store/lesson-call.repo';
import {
  aLesson,
  aStudent,
  GUARDIAN_PROFILE,
  LESSON_ID,
  STUDENT_ID,
  TEACHER_PROFILE,
} from './lesson-call.builder';

const TEACHER: AuthUser = { id: TEACHER_PROFILE, email: null, role: 'teacher' };
const GUARDIAN: AuthUser = { id: GUARDIAN_PROFILE, email: null, role: 'guardian' };

function access(
  o: { role?: Error; stranger?: boolean; lesson?: boolean; onLesson?: boolean } = {},
) {
  const resolve = vi.fn(async () => {
    if (o.role) throw o.role;
    return { role: 'teacher' };
  });
  const repo = {
    ownStudent: vi.fn(async () => o.stranger !== true),
    lesson: vi.fn(async () => (o.lesson === false ? null : aLesson().build())),
    student: vi.fn(async () => (o.onLesson === false ? null : aStudent())),
  };
  const service = new LessonCallAccess(
    { resolve } as unknown as LessonRoleService,
    repo as unknown as LessonCallRepo,
  );
  return { service, resolve, repo };
}

const answer = async (p: Promise<unknown>) => {
  const e = (await p.catch((err: unknown) => err)) as HttpException;
  return [e.getStatus(), e.getResponse()];
};
const staffCall = { user: TEACHER, lessonId: LESSON_ID, studentId: STUDENT_ID };
const familyCall = { user: GUARDIAN, lessonId: LESSON_ID, studentId: STUDENT_ID };
const LESSON_404 = [404, { code: 'lesson_not_found', message: 'lesson_not_found' }];

describe('LessonCallAccess: who may ring (docs/79 §2)', () => {
  it('staff with a role in the lesson ring its student: to_student, as themselves', async () => {
    const { service, resolve, repo } = access();
    expect(await service.staff(staffCall)).toEqual({
      lesson: aLesson().build(),
      student: aStudent(),
      direction: 'to_student',
      callerProfileId: TEACHER_PROFILE,
    });
    expect(resolve).toHaveBeenCalledWith(TEACHER, LESSON_ID);
    expect(repo.student).toHaveBeenCalledWith(LESSON_ID, STUDENT_ID);
  });

  it('staff without a role in the lesson get the same 404 as an unknown lesson', async () => {
    expect(
      await answer(access({ role: new ForbiddenException() }).service.staff(staffCall)),
    ).toEqual(LESSON_404);
    const unknown = access({ role: notFound('lesson_not_found') }).service.staff(staffCall);
    expect(await answer(unknown)).toEqual(LESSON_404);
  });

  it('a student who is not on the lesson: 404, nothing else read', async () => {
    expect(await answer(access({ onLesson: false }).service.staff(staffCall))).toEqual(LESSON_404);
  });

  it('the family rings the teacher of its own student’s lesson: to_teacher', async () => {
    const { service, repo } = access();
    expect(await service.family(familyCall)).toMatchObject({
      direction: 'to_teacher',
      callerProfileId: GUARDIAN_PROFILE,
    });
    expect(repo.ownStudent).toHaveBeenCalledWith(GUARDIAN_PROFILE, STUDENT_ID);
  });

  it('another family’s student is the portal’s 404; a lesson of another student 404', async () => {
    const stranger = access({ stranger: true }).service.family(familyCall);
    const student404 = { code: 'student_not_found', message: 'student_not_found' };
    expect(await answer(stranger)).toEqual([404, student404]);
    expect(await answer(access({ onLesson: false }).service.family(familyCall))).toEqual(
      LESSON_404,
    );
    expect(await answer(access({ lesson: false }).service.family(familyCall))).toEqual(LESSON_404);
  });
});
