import { Inject, Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { badRequest, notFound } from '@/common/http/errors';
import {
  LessonProposalRepo,
  type ProposalRow,
} from '@/modules/teaching/lessons/proposals/lesson-proposals.repo';
import { ProposalDecisionService } from '@/modules/teaching/lessons/proposals/lesson-proposals.service';
import { LessonAccess } from '@/modules/teaching/lessons/store/lesson-access';
import { LessonStore } from '@/modules/teaching/lessons/store/lesson-store';
import { assertTeacherMayChange } from '@/modules/teaching/lessons/teacher-me/teacher-lesson.rules';

interface Answer {
  requestId: string;
  actor: AuthUser;
}
/** `note`: the decline's note, the family reads it. */
type Decline = Answer & { note?: string | undefined };

/**
 * The lesson's own teacher answers a family request (docs/72 Part 7 item 2) through the staff
 * decisions: accept is the reschedule (no override, so a clash is 409 conflict and the request
 * stays pending), decline keeps the time. 404 request_not_found for a teacher's own proposal or
 * an unknown id, 403 for another teacher's lesson.
 */
@Injectable()
export class TeacherAnswerService {
  constructor(
    @Inject(LessonProposalRepo) private readonly proposals: LessonProposalRepo,
    @Inject(LessonStore) private readonly store: LessonStore,
    @Inject(LessonAccess) private readonly access: LessonAccess,
    @Inject(ProposalDecisionService) private readonly deciding: ProposalDecisionService,
  ) {}

  /** The moved lesson's id; 409 lesson_started once the lesson began, 400 date_in_past. */
  async accept({ requestId, actor }: Answer, now = new Date()): Promise<string> {
    const request = await this.ownRequest(requestId, actor);
    const lesson = await this.store.get(request.lesson_id);
    assertTeacherMayChange(lesson, { now, event: 'reschedule' });
    if (Date.parse(request.proposed_starts_at) <= now.getTime()) throw badRequest('date_in_past');
    return this.deciding.approve({ proposalId: requestId, body: {}, actor });
  }

  /** The unchanged lesson's id. */
  async decline({ requestId, actor, note }: Decline): Promise<string> {
    await this.ownRequest(requestId, actor);
    return this.deciding.reject({ proposalId: requestId, actor, ...(note ? { note } : {}) });
  }

  private async ownRequest(id: string, actor: AuthUser): Promise<ProposalRow> {
    const request = await this.proposals.get(id);
    if (request?.requested_by !== 'family') throw notFound('request_not_found');
    await this.access.assertCanTouch(actor, await this.store.get(request.lesson_id));
    return request;
  }
}
