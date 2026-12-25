import type { CrmAnswerDraftBody, CrmAnswerReply } from '@ab/shared';
import { AnswerFlow, AnswerRecorder, refuse } from '@/modules/messaging/numbers/crm/ai/draft/flow';
import { Injectable } from '@nestjs/common';
import { can } from '@/common/auth/permissions';
import type { AuthUser } from '@/common/auth/verify-token';
import { forbidden } from '@/common/http/errors';
import { outgoingTurns } from '@/modules/messaging/numbers/crm/ai/draft/outgoing';
import type { AnswerRow, ChatTextRow } from '@/modules/messaging/numbers/crm/ai/store';
import { CrmInboxAccess } from '@/modules/messaging/numbers/crm/inbox/access';
import { DraftGate } from './draft-gate.service';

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
    private readonly gate: DraftGate,
    private readonly recorder: AnswerRecorder,
    private readonly flow: AnswerFlow,
  ) {}

  async draft(user: AuthUser, body: CrmAnswerDraftBody): Promise<CrmAnswerReply> {
    if (!can(user, 'inbox.send')) throw forbidden('forbidden');
    await this.access.assertSees(this.access.viewer(user), body.conversation_id);
    const before = await this.recorder.prior(body.request_id);
    if (before) return this.again(user, body, before);
    await this.gate.assertAllowed(body.conversation_id);
    await this.gate.take(user.id);
    const keys = [`chat:${user.id}:${body.conversation_id}`, `request:${body.request_id}`];
    return this.once(keys, () => this.write(user, body));
  }

  private again(user: AuthUser, body: CrmAnswerDraftBody, before: AnswerRow) {
    const same = before.asked_by === user.id && before.conversation_id === body.conversation_id;
    if (!same) throw refuse('answers_request_reused');
    return this.recorder.replay(before);
  }

  private async write(user: AuthUser, body: CrmAnswerDraftBody): Promise<CrmAnswerReply> {
    const rows = await this.gate.recent(body.conversation_id);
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
