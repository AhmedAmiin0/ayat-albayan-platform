import type { ChatTextRow } from '@/modules/messaging/numbers/crm/ai/store';

let seq = 0;

/** One messages row as the chat repo reads it: a client's text unless told otherwise. */
export const row = (over: Partial<ChatTextRow> = {}): ChatTextRow => {
  seq += 1;
  return {
    id: `m${String(seq).padStart(4, '0')}`,
    direction: 'inbound',
    body: `رسالة ${seq}`,
    media_mime: null,
    template_key: null,
    marker: null,
    created_at: new Date(Date.UTC(2026, 11, 20, 8, 0, seq)).toISOString(),
    ...over,
  };
};
