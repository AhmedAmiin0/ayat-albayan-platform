import type { ThreadLesson, ThreadView } from '@ab/shared';
import { inbound, message, PHONE, thread as leadRow, uid } from '@/inbox/shared/thread-fixtures';
import type { Log } from './chats.types';

export const GUARDIAN_PHONE = '+966501112223';
/** The id of the lead's first message, a uuid as the API writes it. */
export const LEAD_FIRST_ID = uid('m1');
export const LESSON: ThreadLesson = {
  id: uid('l1'),
  starts_at: '2026-10-04T14:00:00Z',
  meeting_link: null,
  student_names: ['سهيلة'],
  tz: 'Asia/Riyadh',
};

const ago = (ms: number) => new Date(Date.now() - ms).toISOString();
const HOUR = 3_600_000;

/** A lead (new, Facebook ad) inside the 24 h window, with one unread message from her. */
export const leadThread: ThreadView = {
  ...leadRow,
  last_direction: 'inbound',
  last_body: inbound.body,
  last_status: 'delivered',
  last_message_at: ago(HOUR),
  last_inbound_at: ago(HOUR),
  unread_count: 1,
};

/** A guardian whose last message is two days old: the session is closed, only templates go out. */
export const guardianThread: ThreadView = {
  ...leadRow,
  phone_e164: GUARDIAN_PHONE,
  display_name: 'أم يوسف',
  last_message_id: uid('g1'),
  last_direction: 'inbound',
  last_body: 'هل الحلقة بكرة؟',
  last_message_at: ago(48 * HOUR),
  last_inbound_at: ago(48 * HOUR),
  unread_count: 0,
  lead_id: null,
  lead_name: null,
  lead_status: null,
  lead_source: null,
  guardian_id: uid('gd1'),
  guardian_name: 'أم يوسف',
  session_open: false,
  subscribed: true,
  badge: 'subscribed',
};

export function initialLog(): Log {
  return {
    [PHONE]: [message({ ...inbound, id: LEAD_FIRST_ID, created_at: ago(HOUR) })],
    [GUARDIAN_PHONE]: [
      message({
        id: uid('g1'),
        phone_e164: GUARDIAN_PHONE,
        direction: 'inbound',
        status: 'delivered',
        body: 'هل الحلقة بكرة؟',
        created_at: ago(48 * HOUR),
      }),
    ],
  };
}
