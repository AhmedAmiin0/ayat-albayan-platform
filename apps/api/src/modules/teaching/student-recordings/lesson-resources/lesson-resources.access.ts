import { ForbiddenException, Inject, Injectable } from '@nestjs/common';
import { isSales } from '@/common/auth/roles';
import { notFound } from '@/common/http/errors';
import { PortalScopes } from '@/modules/people/portal';
import { TeachersRepo } from '@/modules/people/teachers';
import { LessonResourcesRepo } from './lesson-resources.repo';
import type {
  LessonResourceRow,
  PortalCall,
  ResourceCall,
  ResourceLesson,
  TeacherCall,
} from './lesson-resources.types';

const LESSON_NOT_FOUND = 'lesson_not_found';

/**
 * Who reaches a lesson's resources (rule 9, the API being the gate, as the table's RLS): the
 * lesson's own teacher (another teacher 403), staff holding lessons.read (a salesperson only her
 * own lessons, is_my_sales_lesson), and a portal login whose student attends the lesson (anything
 * else 404, the answer for an unknown id, so ids of other families are not confirmed).
 */
@Injectable()
export class LessonResourcesAccess {
  constructor(
    @Inject(LessonResourcesRepo) private readonly repo: LessonResourcesRepo,
    @Inject(TeachersRepo) private readonly teachers: TeachersRepo,
    @Inject(PortalScopes) private readonly scopes: PortalScopes,
  ) {}

  /** 404 lesson_not_found, 403 unless the caller is the lesson's teacher. */
  async teacher(call: TeacherCall): Promise<ResourceLesson> {
    const [lesson, teacherId] = await Promise.all([
      this.repo.lesson(call.lessonId),
      this.teachers.idByProfile(call.user.id),
    ]);
    if (!lesson) throw notFound(LESSON_NOT_FOUND);
    if (teacherId !== lesson.teacher_id) throw new ForbiddenException();
    return lesson;
  }

  /**
   * 404 lesson_resource_not_found for an unknown or deleted id; 403 unless the caller teaches the
   * lesson now and wrote the resource (a former teacher's row stays hers).
   */
  async ownResource(call: ResourceCall): Promise<LessonResourceRow> {
    const row = await this.repo.byId(call.resourceId);
    if (!row) throw notFound('lesson_resource_not_found');
    const lesson = await this.teacher({ user: call.user, lessonId: row.lesson_id });
    if (row.teacher_id !== lesson.teacher_id) throw new ForbiddenException();
    return row;
  }

  /** The route's permission already let staff in; the lesson must exist and be in her scope. */
  async staff(call: TeacherCall): Promise<ResourceLesson> {
    const [lesson, inScope] = await Promise.all([
      this.repo.lesson(call.lessonId),
      this.salesScope(call),
    ]);
    if (!lesson || !inScope) throw notFound(LESSON_NOT_FOUND);
    return lesson;
  }

  private salesScope(call: TeacherCall): Promise<boolean> {
    const own = { profileId: call.user.id, lessonId: call.lessonId };
    return isSales(call.user) ? this.repo.salesOwns(own) : Promise.resolve(true);
  }

  /** 404 student_not_found for another family's student, 404 lesson_not_found unless attended. */
  async portal(call: PortalCall): Promise<string> {
    await this.scopes.student(call.user, call.studentId);
    const attends = await this.repo.attends(call);
    if (!attends) throw notFound(LESSON_NOT_FOUND);
    return call.lessonId;
  }
}
