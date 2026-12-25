import type { CrmAnswerReply } from '@ab/shared';
import { crmAnswerHandOverReasonSchema } from '@ab/shared';
import type { AnswerRow } from '@/modules/messaging/numbers/crm/ai/store';

/** A stored row as the inbox gets it: a draft with its texts' titles, or a hand-over. */
export function replyOf(row: AnswerRow, titles: readonly { id: string; title: string }[]) {
  const reason = crmAnswerHandOverReasonSchema.safeParse(row.reason);
  if (row.state === 'handed_over') {
    const over: CrmAnswerReply = {
      kind: 'hand_over',
      id: row.id,
      reason: reason.data ?? 'no_knowledge',
    };
    return over;
  }
  const byId = new Map(titles.map((t) => [t.id, t.title]));
  const draft: CrmAnswerReply = {
    kind: 'draft',
    id: row.id,
    text: row.text ?? '',
    sources: row.sources.flatMap((id) => {
      const title = byId.get(id);
      return title === undefined ? [] : [{ id, title }];
    }),
  };
  return draft;
}
