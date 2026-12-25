import { randomUUID } from 'node:crypto';
import type { CrmAnswerReply, CrmAnswerTryBody } from '@ab/shared';
import { AnswerFlow } from '@/modules/messaging/numbers/crm/ai/draft/flow';
import { Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { maskForProvider } from '@/modules/messaging/numbers/crm/ai/draft/outgoing';
import { DraftGate } from './draft-gate.service';

/** POST /crm/answers/try: the admin's question on the knowledge texts only; no chat is read. */
@Injectable()
export class TryService {
  constructor(
    private readonly gate: DraftGate,
    private readonly flow: AnswerFlow,
  ) {}

  async try(user: AuthUser, body: CrmAnswerTryBody): Promise<CrmAnswerReply> {
    await this.gate.take(user.id);
    return this.flow.run({
      mode: 'try',
      user,
      requestId: randomUUID(),
      conversationId: null,
      forMessageId: null,
      turns: [{ from: 'client', text: maskForProvider(body.question) }],
    });
  }
}
