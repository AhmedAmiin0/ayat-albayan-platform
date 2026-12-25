import { refuse } from '@/modules/messaging/numbers/crm/ai/draft/flow';
import { Injectable } from '@nestjs/common';
import { RateLimitRepo } from '@/common/http/rate-limit.repo';
import { AnswersSettings } from '@/modules/messaging/numbers/crm/ai/settings';
import { AnswersChatRepo, type ChatTextRow } from '@/modules/messaging/numbers/crm/ai/store';

/** Per person and minute: enough to retry, too few to page through a chat list. */
const PER_MINUTE = 6;

type Kinds = 'new_client' | 'family';
/** docs/77 §8: new clients only, families too when the setting says so; never anyone else. */
const allowedKinds = (families: boolean): ReadonlySet<string> =>
  new Set<Kinds>(families ? ['new_client', 'family'] : ['new_client']);

/** What must hold before a chat's messages are read: drafts on, the right contact, the limit. */
@Injectable()
export class DraftGate {
  constructor(
    private readonly settings: AnswersSettings,
    private readonly chat: AnswersChatRepo,
    private readonly limit: RateLimitRepo,
  ) {}

  async assertAllowed(conversationId: string): Promise<void> {
    const values = await this.settings.read();
    if (values.crm_answers_mode === 'off') throw refuse('answers_mode_off');
    const kind = await this.chat.kind(conversationId);
    if (!allowedKinds(values.crm_answers_families).has(kind)) {
      throw refuse('answers_not_for_this_chat');
    }
  }

  take(userId: string): Promise<void> {
    return this.limit.takeOrThrow({
      buckets: [{ key: `crm-answers:${userId}`, max: PER_MINUTE }],
      windowMs: 60_000,
    });
  }

  recent(conversationId: string): Promise<ChatTextRow[]> {
    return this.chat.recent(conversationId);
  }
}
