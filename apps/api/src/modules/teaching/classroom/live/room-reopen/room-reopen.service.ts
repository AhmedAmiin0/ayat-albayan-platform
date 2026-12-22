import {
  canEndLesson,
  endOpensAt,
  isClosedLesson,
  reopenVerdict,
  type LessonReopenResult,
  type ReopenVerdict,
} from '@ab/schedule';
import {
  ConflictException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
} from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { LessonRoleService } from '@/modules/teaching/classroom/join/lesson-role.service';
import { RoomReopenRepo } from './room-reopen.repo';

const refused = (code: string) => ({ code, message: code });

/** What each verdict answers; ok goes on to the reopen. */
const REFUSALS: Readonly<Record<ReopenVerdict, (() => HttpException) | null>> = {
  ok: null,
  over: () => new ConflictException(refused('reopen_closed')),
  closed: () => new HttpException(refused('join_closed'), HttpStatus.GONE),
};

/**
 * Undo an end for everyone while the lesson time runs, for the lesson's teacher or an admin (the
 * same role check as the end). Idempotent: a room that is not ended answers reopened false.
 */
@Injectable()
export class RoomReopenService {
  constructor(
    @Inject(LessonRoleService) private readonly roles: LessonRoleService,
    @Inject(RoomReopenRepo) private readonly repo: RoomReopenRepo,
  ) {}

  /** 404 lesson_not_found, 403, 409 reopen_closed after ends_at, 410 join_closed. */
  async reopen(
    input: { user: AuthUser; lessonId: string },
    now = new Date(),
  ): Promise<LessonReopenResult> {
    const { lesson, role } = await this.roles.resolve(input.user, input.lessonId);
    if (!canEndLesson(role)) throw new ForbiddenException();
    const held = !isClosedLesson(lesson.status);
    const refusal = REFUSALS[reopenVerdict({ ends_at: lesson.ends_at, held }, now)];
    if (refusal) throw refusal();
    const reopened = lesson.room_ended_at ? await this.repo.clear(lesson.id) : false;
    return {
      endedAt: null,
      reopened,
      end_opens_at: endOpensAt(lesson, await this.repo.endBeforeMin()),
      server_now: now.toISOString(),
    };
  }
}
