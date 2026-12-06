import { currentServerNow } from '@ab/client-core';
import { message, PHONE, thread } from '@/inbox/shared/thread-fixtures';

export const ID = 'b1111111-1111-4111-8111-111111111111';
export const PATH = `/threads/${encodeURIComponent(PHONE)}/messages/${ID}/reaction`;
const now = currentServerNow().toISOString();
export const open = { ...thread, reactable: true, session_open: true, last_inbound_at: now };
export const text = message({
  id: ID,
  lead_id: null,
  direction: 'inbound',
  status: 'delivered',
  body: 'السلام عليكم',
  replyable: true,
  created_at: now,
});
