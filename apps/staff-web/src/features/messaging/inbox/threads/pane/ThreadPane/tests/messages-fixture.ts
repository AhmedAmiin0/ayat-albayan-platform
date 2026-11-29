import { uid } from '@/features/messaging/inbox/testing/uid';
import { message } from '@/features/messaging/inbox/testing/inbox-fixture';

const LINK = 'https://wa.me/966501234567?text=x';
export const FAILED = message({
  id: 'e5555555-5555-4555-8555-555555555555',
  lead_id: null,
  direction: 'outbound',
  status: 'failed',
  body: 'تذكير بالحلقة',
  error_code: '131049',
  click_to_chat: LINK,
  created_at: '2026-10-01T11:00:00Z',
});
const WAITING = message({
  id: uid('m-w'),
  direction: 'outbound',
  status: 'queued',
  template_key: 'renewal_due',
  body: 'بقيت حلقتان',
  click_to_chat: LINK,
  created_at: '2026-10-01T12:00:00Z',
});
export const PHOTO = message({
  id: uid('m-p'),
  body: null,
  media_mime: 'image/jpeg',
  media_url: 'https://sb.test/signed/p.jpg',
});
export const CONFIRM = message({
  id: uid('m-c'),
  body: 'تمام، هنحضر',
  guardian_id: uid('g-1'),
  interactive_payload: { payload: 'confirm:l-1' },
  lesson_id: uid('l-1'),
  lesson: { starts_at: '2026-10-04T14:00:00Z', status: 'confirmed' },
});
const UNLINKED = message({ id: uid('m-u'), body: 'تمام', guardian_id: uid('g-1') });
export const HANDED = message({
  ...FAILED,
  id: 'f6666666-6666-4666-8666-666666666666',
  body: 'رسالة باليد',
  error_code: 'handed_off',
  created_at: '2026-10-01T11:30:00Z',
});
export const THREAD = [PHOTO, CONFIRM, UNLINKED, FAILED, HANDED, WAITING];
