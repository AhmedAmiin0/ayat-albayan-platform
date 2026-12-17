import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import type { AuthUser } from '@/common/auth/verify-token';
import type { PortalScopes } from '@/modules/people/portal';
import type { TeachersRepo } from '@/modules/people/teachers';
import { NO_OWNERSHIP } from '@/modules/sales/sales';
import { salesOwnsLesson } from '@/modules/teaching/student-recordings/lesson-resources/lesson-resources.mapper';
import { LessonResourcesAccess } from '@/modules/teaching/student-recordings/lesson-resources/lesson-resources.access';
import type { LessonResourcesRepo } from '@/modules/teaching/student-recordings/lesson-resources/lesson-resources.repo';
import {
  aResource,
  GUARDIAN,
  LESSON,
  OTHER_GUARDIAN,
  OTHER_TEACHER,
  OTHER_STUDENT,
  repoFake,
  RESOURCE,
  scopesFake,
  STUDENT,
  TEACHER,
  teachersFake,
} from './lesson-resource.builder';

const UNKNOWN = '99999999-9999-4999-8999-999999999999';
const ADMIN: AuthUser = { id: 'admin-1', email: null, role: 'admin' };
const SALES: AuthUser = { id: 'sales-1', email: null, role: 'sales' };

const wired = (repo = repoFake()) =>
  new LessonResourcesAccess(
    repo as unknown as LessonResourcesRepo,
    teachersFake() as unknown as TeachersRepo,
    scopesFake() as unknown as PortalScopes,
  );

describe('lesson resources access: the teacher', () => {
  it('lets the lesson’s own teacher in', async () => {
    await expect(wired().teacher({ user: TEACHER, lessonId: LESSON })).resolves.toMatchObject({
      id: LESSON,
    });
  });

  it('answers 403 to the teacher of another lesson', async () => {
    const call = wired().teacher({ user: OTHER_TEACHER, lessonId: LESSON });
    await expect(call).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('answers 404 for an unknown lesson', async () => {
    const call = wired().teacher({ user: TEACHER, lessonId: UNKNOWN });
    await expect(call).rejects.toBeInstanceOf(NotFoundException);
  });

  it('answers 404 for an unknown resource and 403 for another teacher’s', async () => {
    const repo = repoFake();
    repo.byId.mockResolvedValueOnce(null);
    const missing = wired(repo).ownResource({ user: TEACHER, resourceId: UNKNOWN });
    await expect(missing).rejects.toBeInstanceOf(NotFoundException);
    const foreign = wired().ownResource({ user: OTHER_TEACHER, resourceId: RESOURCE });
    await expect(foreign).rejects.toBeInstanceOf(ForbiddenException);
  });

  it("answers 403 for a resource another teacher wrote on the teacher's lesson", async () => {
    const repo = repoFake();
    repo.byId.mockResolvedValueOnce(aResource({ teacher_id: 'T-before' }).file().build());
    const call = wired(repo).ownResource({ user: TEACHER, resourceId: RESOURCE });
    await expect(call).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('hands the teacher a deleted resource of their own (a repeat delete)', async () => {
    const repo = repoFake();
    repo.byId.mockResolvedValueOnce(aResource().deleted().build());
    const row = await wired(repo).ownResource({ user: TEACHER, resourceId: RESOURCE });
    expect(row.deleted_at).not.toBeNull();
  });
});

describe('lesson resources access: staff and family', () => {
  it('lets staff read an existing lesson, 404 for an unknown one', async () => {
    const repo = repoFake();
    await expect(wired(repo).staff({ user: ADMIN, lessonId: LESSON })).resolves.toMatchObject({
      id: LESSON,
    });
    const unknown = wired().staff({ user: ADMIN, lessonId: UNKNOWN });
    await expect(unknown).rejects.toBeInstanceOf(NotFoundException);
    expect(repo.salesOwns).not.toHaveBeenCalled();
  });

  it('a salesperson reads only her own lessons (as RLS), 404 for any other', async () => {
    const repo = repoFake();
    await expect(wired(repo).staff({ user: SALES, lessonId: LESSON })).resolves.toMatchObject({
      id: LESSON,
    });
    expect(repo.salesOwns).toHaveBeenCalledWith({ profileId: SALES.id, lessonId: LESSON });
    repo.salesOwns.mockResolvedValueOnce(false);
    const foreign = wired(repo).staff({ user: SALES, lessonId: LESSON });
    await expect(foreign).rejects.toBeInstanceOf(NotFoundException);
  });

  it('lets a guardian read the lesson their student attends', async () => {
    const call = { user: GUARDIAN, studentId: STUDENT, lessonId: LESSON };
    await expect(wired().portal(call)).resolves.toBe(LESSON);
  });

  it('answers 404 to another family, before any lesson read', async () => {
    const repo = repoFake();
    const call = { user: OTHER_GUARDIAN, studentId: STUDENT, lessonId: LESSON };
    await expect(wired(repo).portal(call)).rejects.toBeInstanceOf(NotFoundException);
    expect(repo.attends).not.toHaveBeenCalled();
  });

  it('answers 404 lesson_not_found for a lesson the student does not attend', async () => {
    const call = { user: OTHER_GUARDIAN, studentId: OTHER_STUDENT, lessonId: LESSON };
    await expect(wired().portal(call)).rejects.toBeInstanceOf(NotFoundException);
  });
});

describe("a salesperson's lesson (is_my_sales_lesson)", () => {
  const own = { ...NO_OWNERSHIP, leadIds: ['lead-1'], studentIds: ['st-1'] };
  const facts = (lead: string | null, students: string[]) => ({
    rule: { created_from_lead_id: lead },
    lesson_students: students.map((student_id) => ({ student_id })),
  });

  it('booked from her lead, or a lesson of her student', () => {
    expect(salesOwnsLesson(own, facts('lead-1', []))).toBe(true);
    expect(salesOwnsLesson(own, facts(null, ['st-9', 'st-1']))).toBe(true);
  });

  it("another's lead and students, no rule, or no lesson: not hers", () => {
    expect(salesOwnsLesson(own, facts('lead-2', ['st-9']))).toBe(false);
    expect(salesOwnsLesson(own, { rule: null, lesson_students: [] })).toBe(false);
    expect(salesOwnsLesson(own, null)).toBe(false);
  });
});
