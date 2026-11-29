import { isOpenLesson, joinWindow, type JoinRole, type RoomOpenResult } from '@ab/schedule';
import { ForbiddenException, HttpException, HttpStatus, Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { conflict, notFound } from '@/common/http/errors';
import { ClassroomRepo, type JoinLesson } from '@/modules/teaching/classroom/classroom.repo';
import { LessonRoleService } from './lesson-role.service';

/** Only the lesson's admin or teacher opens its room, and only while the lesson is open. */
function assertMayOpen(role: JoinRole, status: JoinLesson['status']): void {
  if (role !== 'admin' && role !== 'teacher') throw new ForbiddenException();
  if (!isOpenLesson(status)) throw conflict('lesson_not_open', { status });
}

/** Stamped once; window opens at min(room_opened_at, starts_at - 15 min); 409 or 410 otherwise. */
@Injectable()
export class RoomOpenService {
  constructor(
    private readonly roles: LessonRoleService,
    private readonly queries: ClassroomRepo,
  ) {}

  async open(
    input: { user: AuthUser; lessonId: string },
    now = new Date(),
  ): Promise<RoomOpenResult> {
    const { lesson, role } = await this.roles.resolve(input.user, input.lessonId);
    assertMayOpen(role, lesson.status);
    const win = await this.queries.joinWindow();
    if (joinWindow(lesson, now, win).state === 'closed') {
      throw new HttpException({ code: 'join_closed', message: 'join_closed' }, HttpStatus.GONE);
    }
    const opened = await this.stamped(lesson, now);
    const at = opened.room_opened_at ?? now.toISOString();
    return { ...joinWindow({ ...opened, room_opened_at: at }, now, win), room_opened_at: at };
  }

  /** The lesson with its room_opened_at, stamped now when this is the first opening. */
  private async stamped(lesson: JoinLesson, now: Date) {
    if (lesson.room_opened_at) return lesson;
    const opened = await this.queries.openRoom(lesson.id, now.toISOString());
    if (!opened) throw notFound('lesson_not_found');
    return opened;
  }
}
