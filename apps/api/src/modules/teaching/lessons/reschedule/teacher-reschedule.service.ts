import type { TeacherRescheduleRequest } from '@ab/schedule';
import { Inject, Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { badRequest } from '@/common/http/errors';
import { LessonAccess } from '@/modules/teaching/lessons/store/lesson-access';
import { LessonStore } from '@/modules/teaching/lessons/store/lesson-store';
import { assertTeacherMayChange } from '@/modules/teaching/lessons/teacher-me/teacher-lesson.rules';
import { RescheduleOneService } from './reschedule-one.service';

interface TeacherMove {
  lessonId: string;
  body: TeacherRescheduleRequest;
  actor: AuthUser;
}

/**
 * The teacher's scope of the one-occurrence reschedule (docs/72 Part 7 item 1): her own lesson
 * only (403), open and not started by the server clock (409), to a future time (400), with her
 * as the teacher and never over a clash (no override: 409 conflict). RescheduleOneService does
 * the move, so the family and the teacher hear it through the schedule notices.
 */
@Injectable()
export class TeacherRescheduleService {
  constructor(
    @Inject(LessonStore) private readonly store: LessonStore,
    @Inject(LessonAccess) private readonly access: LessonAccess,
    @Inject(RescheduleOneService) private readonly one: RescheduleOneService,
  ) {}

  /** Returns the moved lesson's id. */
  async reschedule({ lessonId, body, actor }: TeacherMove, now = new Date()): Promise<string> {
    const lesson = await this.store.get(lessonId);
    await this.access.assertCanTouch(actor, lesson);
    assertTeacherMayChange(lesson, { now, event: 'reschedule' });
    if (Date.parse(body.startsAt) <= now.getTime()) throw badRequest('date_in_past');
    const move = { scope: 'one' as const, startsAt: body.startsAt, reason: body.reason };
    return this.one.reschedule({ lessonId, body: move, actor });
  }
}
