import type { ReopenChoice, ThreadNote, ThreadView } from '@ab/shared';
import type { WhatsappEnv } from '@/config/env/env';
import { looksCrmHistory } from '@/modules/messaging/whatsapp';
import type { FamilyTag } from '@/modules/messaging/inbox/people/thread-people.mapper';
import type { ThreadRow } from './threads.mapper';

type LastFields = Pick<
  ThreadView,
  | 'phone_e164'
  | 'last_message_id'
  | 'last_direction'
  | 'last_body'
  | 'last_status'
  | 'last_message_at'
>;

/** A thread exists only with a message, so last-message fields are set despite nullable types. */
export const lastMessageFields = (row: ThreadRow): LastFields => ({
  phone_e164: row.phone_e164 ?? '',
  last_message_id: row.last_message_id ?? '',
  last_direction: row.last_direction ?? 'inbound',
  last_body: lastBody(row),
  last_status: row.last_status ?? 'delivered',
  last_message_at: row.last_message_at ?? '',
});

/** Only when set: the unsupported marker and the staff note. */
export const lastExtras = (row: ThreadNote & { last_unsupported?: boolean }) => ({
  ...(row.last_unsupported ? { last_unsupported: true } : {}),
  ...(row.last_note ? { last_note: row.last_note } : {}),
});

/** An old-CRM file's last body is only its storage link: the list shows the media label instead. */
function lastBody(row: ThreadRow): string | null {
  const shape = {
    direction: row.last_direction,
    media_mime: row.last_media_mime,
    body: row.last_body,
  };
  return looksCrmHistory(shape) ? null : row.last_body;
}

/** A Kapso chat line holds a late text while it can reopen; reopen_choice picks the note. */
export const tryAfterWindow = (
  chat: WhatsappEnv | null,
  usable: ReopenChoice | null | undefined,
) => {
  const choice = chat?.provider === 'kapso' ? (usable ?? null) : null;
  return choice ? { try_after_window: true, reopen_choice: choice } : {};
};

const NO_TAG: FamilyTag = { badge: 'none', unpaid: false, ring: null };

/** None for a lead, a teacher or a stranger. */
type FamilyFields = Pick<ThreadView, 'subscribed' | 'badge' | 'unpaid' | 'ring'>;
const NO_FAMILY: FamilyFields = { subscribed: false, badge: null, unpaid: false, ring: null };

/** A guardian's chat carries the family tags (none set: NO_TAG); anyone else none. */
export function familyFields(
  guardianId: string | null,
  tag: FamilyTag | null | undefined,
): FamilyFields {
  if (!guardianId) return NO_FAMILY;
  const { badge, unpaid, ring } = tag ?? NO_TAG;
  return { subscribed: badge === 'subscribed', badge, unpaid, ring: ring ?? null };
}
