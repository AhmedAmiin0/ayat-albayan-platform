import type { CrmAnswerDraftBody, CrmAnswerReply } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { can } from '@/common/auth/permissions';
import type { AuthUser } from '@/common/auth/verify-token';
import { forbidden } from '@/common/http/errors';
import { RateLimitRepo } from '@/common/http/rate-limit.repo';
import { AnswersSettings } from '@/modules/messaging/numbers/crm/ai/settings';
import {
  AnswersChatRepo,
  type AnswerRow,
  AnswersRepo,
  type ChatTextRow,
  KnowledgeRepo,
} from '@/modules/messaging/numbers/crm/ai/store';
import { outgoingTurns } from '@/modules/messaging/numbers/crm/ai/draft/outgoing';
import { CrmInboxAccess } from '@/modules/messaging/numbers/crm/inbox/access';
import { refuse } from './answer-failures';
import { AnswerFlow } from './answer-flow.service';
import { replyOf } from './answer-reply.mapper';

/** Per person and minute: enough to retry, too few to page through a chat list. */
const PER_MINUTE = 6;

type Kinds = 'new_client' | 'family';
/** docs/77 §8: new clients only, families too when the setting says so; never anyone else. */
const allowedKinds = (families: boolean): ReadonlySet<string> =>
  new Set<Kinds>(families ? ['new_client', 'family'] : ['new_client']);

const latestInbound = (rows: readonly ChatTextRow[]): string | null =>
  rows.find((r) => r.direction === 'inbound')?.id ?? null;

/**
 * POST /crm/answers/draft: the caller must hold inbox.ai_suggest (route) and be able to write in
 * this chat (inbox.send and seeing it, as the inbox's own write path asks). Every refusal comes
 * before the chat's messages are read, so nothing of a refused chat leaves the server.
 */
@Injectable()
export class DraftService {
  private readonly running = new Set<string>();

  constructor(
    private readonly access: CrmInboxAccess,
    private readonly settings: AnswersSettings,
    private readonly chat: AnswersChatRepo,
    private readonly answers: AnswersRepo,
    private readonly knowledge: KnowledgeRepo,
    private readonly limit: RateLimitRepo,
    private readonly flow: AnswerFlow,
  ) {}

  async draft(user: AuthUser, body: CrmAnswerDraftBody): Promise<CrmAnswerReply> {
    if (!can(user, 'inbox.send')) throw forbidden('forbidden');
    await this.access.assertSees(this.access.viewer(user), body.conversation_id);
    const before = await this.answers.byRequest(body.request_id);
    if (before) return this.again(user, body, before);
    await this.assertAllowed(body.conversation_id);
    await this.limit.takeOrThrow({
      buckets: [{ key: `crm-answers:${user.id}`, max: PER_MINUTE }],
      windowMs: 60_000,
    });
    const keys = [`chat:${user.id}:${body.conversation_id}`, `request:${body.request_id}`];
    return this.once(keys, () => this.write(user, body));
  }

  private async again(user: AuthUser, body: CrmAnswerDraftBody, before: AnswerRow) {
    const same = before.asked_by === user.id && before.conversation_id === body.conversation_id;
    if (!same) throw refuse('answers_request_reused');
    return replyOf(before, await this.knowledge.titles(before.sources));
  }

  private async assertAllowed(conversationId: string): Promise<void> {
    const values = await this.settings.read();
    if (values.crm_answers_mode === 'off') throw refuse('answers_mode_off');
    const kind = await this.chat.kind(conversationId);
    if (!allowedKinds(values.crm_answers_families).has(kind)) {
      throw refuse('answers_not_for_this_chat');
    }
  }

  private async write(user: AuthUser, body: CrmAnswerDraftBody): Promise<CrmAnswerReply> {
    const rows = await this.chat.recent(body.conversation_id);
    return this.flow.run({
      mode: 'draft',
      user,
      requestId: body.request_id,
      conversationId: body.conversation_id,
      forMessageId: latestInbound(rows),
      turns: outgoingTurns(rows),
    });
  }

  /** One running draft per person and chat, and per request id (this API instance). */
  private async once<T>(keys: readonly string[], work: () => Promise<T>): Promise<T> {
    if (keys.some((k) => this.running.has(k))) throw refuse('answers_draft_running');
    keys.forEach((k) => this.running.add(k));
    try {
      return await work();
    } finally {
      keys.forEach((k) => this.running.delete(k));
    }
  }
}
