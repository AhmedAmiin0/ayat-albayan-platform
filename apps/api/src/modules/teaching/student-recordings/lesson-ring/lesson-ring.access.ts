import { Inject, Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { forbidden, notFound } from '@/common/http/errors';
import { PortalScopes } from '@/modules/people/portal';
import { TeachersRepo } from '@/modules/people/teachers';
import { LessonRingRepo } from './lesson-ring.repo';
import type { FamilyLessonCall, FamilyRingLesson, RingLesson } from './lesson-ring.types';

const LESSON_NOT_FOUND = 'lesson_not_found';

/** Who reaches a lesson's ring (rule 9, the API being the gate): its teacher, or its family. */
@Injectable()
export class LessonRingAccess {
  constructor(
    @Inject(LessonRingRepo) private readonly repo: LessonRingRepo,
    @Inject(TeachersRepo) private readonly teachers: TeachersRepo,
    @Inject(PortalScopes) private readonly scopes: PortalScopes,
  ) {}

  /** Only the lesson's own teacher rings from it; an admin too gets 403 (docs/76 §9.1). */
  async teacher(actor: AuthUser, lessonId: string): Promise<RingLesson> {
    const [teacherId, lesson] = await Promise.all([
      this.teachers.idByProfile(actor.id),
      this.repo.lessonForRing(lessonId),
    ]);
    if (teacherId === null) throw notFound('teacher_not_linked');
    if (lesson === null) throw notFound(LESSON_NOT_FOUND);
    if (lesson.teacher_id !== teacherId) throw forbidden('not_your_lesson');
    return lesson;
  }

  /** The login's own student (else 404 student_not_found), on this lesson (else 404). */
  async family(actor: AuthUser, call: FamilyLessonCall): Promise<FamilyRingLesson> {
    const [, lesson] = await Promise.all([
      this.scopes.student(actor, call.studentId),
      this.repo.lessonForRing(call.lessonId),
    ]);
    const student = lesson?.students.find((s) => s.id === call.studentId);
    if (!lesson || !student) throw notFound(LESSON_NOT_FOUND);
    return { lesson, student };
  }
}
