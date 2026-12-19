import type { LessonCallDirection } from '@ab/schedule';
import { ForbiddenException, Inject, Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { notFound } from '@/common/http/errors';
import { LessonRoleService } from '@/modules/teaching/classroom/join/lesson-role.service';
import { LessonCallRepo } from '@/modules/teaching/classroom/live/lesson-call/store/lesson-call.repo';
import type { CallSide } from './lesson-call.types';

/** A press or a state read: the login, and the lesson and student it names. */
interface CallInput {
  user: AuthUser;
  lessonId: string;
  studentId: string;
}

const lessonNotFound = () => notFound('lesson_not_found');

/** A lesson this login has no role in reads as unknown: its id is not confirmed (rule 9). */
const hidden = (e: unknown): never => {
  throw e instanceof ForbiddenException ? lessonNotFound() : e;
};

/**
 * Who may ring (docs/79 §2): staff with a role in the lesson (its teacher, an assigned assistant,
 * an admin; LessonRoleService, as the room's own join) ring one of its students; the family of a
 * student on the lesson (the portal's own scope, portal_students_of) rings its teacher. Anything
 * else is 404 (another family's student: student_not_found, as the portal answers), and the
 * student must be on the lesson.
 */
@Injectable()
export class LessonCallAccess {
  constructor(
    @Inject(LessonRoleService) private readonly roles: LessonRoleService,
    @Inject(LessonCallRepo) private readonly repo: LessonCallRepo,
  ) {}

  async staff(input: CallInput): Promise<CallSide> {
    await this.roles.resolve(input.user, input.lessonId).catch(hidden);
    return this.side(input, 'to_student');
  }

  async family(input: CallInput): Promise<CallSide> {
    const own = await this.repo.ownStudent(input.user.id, input.studentId);
    if (!own) throw notFound('student_not_found');
    return this.side(input, 'to_teacher');
  }

  private async side(input: CallInput, direction: LessonCallDirection): Promise<CallSide> {
    const [lesson, student] = await Promise.all([
      this.repo.lesson(input.lessonId),
      this.repo.student(input.lessonId, input.studentId),
    ]);
    if (!lesson || !student) throw lessonNotFound();
    return { lesson, student, direction, callerProfileId: input.user.id };
  }
}
