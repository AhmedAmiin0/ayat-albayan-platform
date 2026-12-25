import { randomUUID } from 'node:crypto';
import type { CrmAnswerReply, CrmAnswerTryBody } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { RateLimitRepo } from '@/common/http/rate-limit.repo';
import { maskForProvider } from '@/modules/messaging/numbers/crm/ai/draft/outgoing';
import { AnswerFlow } from './answer-flow.service';

const PER_MINUTE = 6;

/** POST /crm/answers/try: the admin's question on the knowledge texts only; no chat is read. */
@Injectable()
export class TryService {
  constructor(
    private readonly limit: RateLimitRepo,
    private readonly flow: AnswerFlow,
  ) {}

  async try(user: AuthUser, body: CrmAnswerTryBody): Promise<CrmAnswerReply> {
    await this.limit.takeOrThrow({
      buckets: [{ key: `crm-answers:${user.id}`, max: PER_MINUTE }],
      windowMs: 60_000,
    });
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
