import type { CrmAnswerStateBody } from '@ab/shared';
import { refuse } from '@/modules/messaging/numbers/crm/ai/draft/flow';
import { Injectable } from '@nestjs/common';
import { AuditService } from '@/common/audit/audit.service';
import type { AuthUser } from '@/common/auth/verify-token';
import { notFound } from '@/common/http/errors';
import { AnswersRepo } from '@/modules/messaging/numbers/crm/ai/store';

/** PATCH /crm/answers/:id: what became of a draft, told only by the person who asked for it. */
@Injectable()
export class AnswerStateService {
  constructor(
    private readonly answers: AnswersRepo,
    private readonly audit: AuditService,
  ) {}

  async set(user: AuthUser, id: string, body: CrmAnswerStateBody): Promise<void> {
    const row = await this.answers.byId(id);
    if (row?.mode !== 'draft' || row.state === 'handed_over') {
      throw notFound('answer_not_found');
    }
    if (row.asked_by !== user.id) throw refuse('answers_not_yours', 403);
    await this.answers.setState(id, body.state);
    await this.audit.record({
      actorId: user.id,
      entity: 'crm_ai_answers',
      entityId: id,
      action: 'answer_state',
      before: { state: row.state },
      after: { state: body.state },
    });
  }
}
