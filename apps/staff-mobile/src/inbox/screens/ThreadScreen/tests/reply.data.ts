import { currentServerNow } from '@ab/client-core';
import { message, uid } from '@/inbox/shared/thread-fixtures';

export const minutesAgo = (n: number) =>
  new Date(currentServerNow().getTime() - n * 60_000).toISOString();
export const asked = message({
  id: uid('m1'),
  direction: 'inbound',
  status: 'delivered',
  body: 'السلام عليكم\nأريد تسجيل ابنتي',
  replyable: true,
  forwardable: true,
  created_at: minutesAgo(10),
});
export const ours = message({
  id: uid('m2'),
  body: 'أهلًا وسهلًا',
  status: 'sent',
  replyable: true,
  created_at: minutesAgo(8),
});
export const forwarded = message({
  id: uid('m3'),
  body: 'رابط الحلقة',
  status: 'sent',
  forwarded: true,
  created_at: minutesAgo(6),
});
