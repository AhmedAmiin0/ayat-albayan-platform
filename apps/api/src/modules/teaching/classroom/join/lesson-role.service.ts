import type { JoinRole } from '@ab/schedule';
import { ForbiddenException, Injectable } from '@nestjs/common';
import type { AuthUser, Role } from '@/common/auth/verify-token';
import { notFound } from '@/common/http/errors';
import { TeachersRepo } from '@/modules/people/teachers';
import { ClassroomRepo, type JoinLesson } from '@/modules/teaching/classroom/classroom.repo';

type StaffRole = Exclude<JoinRole, 'guest'>;
type RoleCheck = (user: AuthUser, lesson: JoinLesson) => Promise<StaffRole | null>;

/**
 * A login's role in one lesson's room (rule 9, the API being the only gate): any admin; the teacher
 * of that lesson; an assistant assigned to one of its students; a salesperson as `sales` for a
 * trial booked from one of their leads (sales-lessons.ts) and as `assistant` for any other lesson
 * (docs/16: sales also do the assistant's job). Nobody else, guardians included (they come by the
 * guest link). Shared by joining, removing someone, and the recordings list.
 */
@Injectable()
export class LessonRoleService {
  constructor(
    private readonly queries: ClassroomRepo,
    private readonly teachers: TeachersRepo,
  ) {}

  /** 404 lesson_not_found, 403 when the login has no role in this lesson. */
  async resolve(
    user: AuthUser,
    lessonId: string,
  ): Promise<{ lesson: JoinLesson; role: StaffRole }> {
    const lesson = await this.queries.lesson(lessonId);
    if (!lesson) throw notFound('lesson_not_found');
    return { lesson, role: await this.roleOf(user, lesson) };
  }

  /**
   * The name shown in the room: the teacher's display name, else the profile name, else the role.
   */
  async nameOf(user: AuthUser, ctx: { role: JoinRole; lesson: JoinLesson }): Promise<string> {
    const teacher =
      ctx.role === 'teacher' ? await this.queries.teacherName(ctx.lesson.teacher_id) : null;
    return (teacher ?? (await this.queries.profileName(user.id)) ?? ctx.role).slice(0, 30);
  }

  /** Each base role's check; a role missing here has no place in a lesson's room. */
  private readonly checks: Partial<Record<Role, RoleCheck>> = {
    admin: () => Promise.resolve('admin'),
    teacher: async (user, lesson) =>
      (await this.teachers.idByProfile(user.id)) === lesson.teacher_id ? 'teacher' : null,
    assistant: async (user, lesson) =>
      (await this.queries.assistsLesson(user.id, lesson.id)) ? 'assistant' : null,
    // docs/16: a salesperson is also the academy's classroom assistant: her own trial as sales,
    // any other lesson as assistant.
    sales: async (user, lesson) =>
      (await this.queries.salesOwnsLesson(user.id, lesson.id)) ? 'sales' : 'assistant',
  };

  private async roleOf(user: AuthUser, lesson: JoinLesson): Promise<StaffRole> {
    const check = user.role ? this.checks[user.role] : undefined;
    const role = await check?.(user, lesson);
    if (!role) throw new ForbiddenException();
    return role;
  }
}
