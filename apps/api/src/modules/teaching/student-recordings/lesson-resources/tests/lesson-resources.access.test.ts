import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import type { PortalScopes } from '@/modules/people/portal';
import type { TeachersRepo } from '@/modules/people/teachers';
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

  it('hands the teacher a deleted resource of their own (a repeat delete)', async () => {
    const repo = repoFake();
    repo.byId.mockResolvedValueOnce(aResource().deleted().build());
    const row = await wired(repo).ownResource({ user: TEACHER, resourceId: RESOURCE });
    expect(row.deleted_at).not.toBeNull();
  });
});

describe('lesson resources access: staff and family', () => {
  it('lets staff read an existing lesson, 404 for an unknown one', async () => {
    await expect(wired().staff(LESSON)).resolves.toMatchObject({ id: LESSON });
    await expect(wired().staff(UNKNOWN)).rejects.toBeInstanceOf(NotFoundException);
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
