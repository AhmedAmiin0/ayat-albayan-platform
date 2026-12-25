import type { AnswerRow, ChatTextRow } from '@/modules/messaging/numbers/crm/ai/store';
import type { AnswerWrite } from '@/modules/messaging/numbers/crm/ai/store/store.types';
import { ANSWER, type AnswersMocks, CHAT, K1, USERS } from './crm-answers.fakes';

export const TEXT = { id: K1, title: 'الحلقة التجريبية', body: 'الحلقة التجريبية مجانية.' };

let seq = 0;
export const msg = (body: string, over: Partial<ChatTextRow> = {}): ChatTextRow => {
  seq += 1;
  return {
    id: `e0000000-0000-4000-8000-${String(seq).padStart(12, '0')}`,
    direction: 'inbound',
    body,
    media_mime: null,
    template_key: null,
    marker: null,
    created_at: new Date(Date.UTC(2026, 11, 20, 8, 0, seq)).toISOString(),
    ...over,
  };
};

export const stored = (over: Partial<AnswerRow> = {}): AnswerRow => ({
  id: ANSWER,
  mode: 'draft',
  conversation_id: CHAT,
  asked_by: USERS.sales.id,
  state: 'shown',
  text: TEXT.body,
  sources: [K1],
  reason: null,
  ...over,
});

/** A new client's chat the caller sees, one question, one matching text, nothing stored yet. */
export function newClientChat(m: AnswersMocks, newestFirst = [msg('هل الحلقة التجريبية مجانية؟')]) {
  m.inbox.seers.mockImplementation(async (i: { profiles: string[] }) => new Set(i.profiles));
  m.chat.kind.mockResolvedValue('new_client');
  m.chat.recent.mockResolvedValue(newestFirst);
  m.knowledge.find.mockResolvedValue([TEXT]);
  m.knowledge.titles.mockResolvedValue([{ id: K1, title: TEXT.title }]);
  m.answers.byRequest.mockResolvedValue(null);
  m.answers.add.mockImplementation(async (w: AnswerWrite) =>
    stored({ state: w.state, text: w.text, reason: w.reason, sources: [...w.sources] }),
  );
  m.provider.calls.length = 0;
  m.provider.next = null;
}
