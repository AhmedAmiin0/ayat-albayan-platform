import { isOpenLesson, type LessonProposalRequest } from '@ab/schedule';
import { Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { badRequest } from '@/common/http/errors';
import { LessonAccess } from '@/modules/teaching/lessons/store/lesson-access';
import { LessonProposalRepo } from './lesson-proposals.repo';
import { LessonStore } from '@/modules/teaching/lessons/store/lesson-store';
import { invalidTransition } from '@/modules/teaching/lessons/status/transition';

interface ProposeInput {
  lessonId: string;
  body: LessonProposalRequest;
  actor: AuthUser;
}

/** A teacher's proposed new time for their own open lesson (R-SCH-08); returns the lesson id. */
@Injectable()
export class LessonProposeService {
  constructor(
    private readonly proposals: LessonProposalRepo,
    private readonly store: LessonStore,
    private readonly access: LessonAccess,
  ) {}

  /** 403 not theirs, 409 closed lesson / proposal_pending, 400 date_in_past. */
  async propose({ lessonId, body, actor }: ProposeInput): Promise<string> {
    const lesson = await this.store.get(lessonId);
    await this.access.assertCanTouch(actor, lesson);
    if (!isOpenLesson(lesson.status)) throw invalidTransition(lesson.status, 'reschedule');
    if (Date.parse(body.startsAt) <= Date.now()) throw badRequest('date_in_past');
    await this.proposals.create({
      lesson_id: lesson.id,
      teacher_id: lesson.teacher_id,
      proposed_starts_at: new Date(body.startsAt).toISOString(),
      note: body.note || null,
      created_by: actor.id,
    });
    return lesson.id;
  }
}
