import {
  crmInboxRowSchema,
  crmInboxTeamPersonSchema,
  isOnline,
  type CrmInboxRow,
  type CrmInboxTeamPerson,
} from '@ab/shared';
import { asResponse } from '@/common/http/returns';
import { shownBody } from '@/modules/messaging/whatsapp/messages/crm-history/crm-history-url';
import { personOf } from '@/modules/messaging/numbers/crm/inbox/access';
import type {
  CrmChatRow,
  CrmPageRow,
  CrmTeamRow,
} from '@/modules/messaging/numbers/crm/inbox/store';

interface Names {
  people: ReadonlyMap<string, string>;
  chats: ReadonlyMap<string, CrmChatRow>;
}

const previewOf = (chat: CrmChatRow): string | null =>
  shownBody({
    direction: chat.last_direction,
    media_mime: chat.last_media_mime,
    body: chat.last_body,
  });

/** One page row; `thread` is the phone here, the teacher's mask makes it a ref. */
export function toInboxRow(r: CrmPageRow, names: Names): CrmInboxRow {
  const chat = names.chats.get(r.phone_e164);
  return asResponse(crmInboxRowSchema, {
    conversation_id: r.conversation_id,
    thread: r.phone_e164,
    channel: r.channel,
    status: r.status,
    assignee: personOf(r.assignee_id, names.people),
    snoozed_until: r.snoozed_until,
    last_message_at: r.last_message_at,
    my_unread: r.my_unread,
    display_name: chat?.display_name ?? null,
    last_preview: chat ? previewOf(chat) : null,
  });
}

/** Online: seen within the presence window (PRESENCE_RECENT_MS, no live socket server side). */
export const toTeamPerson = (r: CrmTeamRow, now: Date): CrmInboxTeamPerson =>
  asResponse(crmInboxTeamPersonSchema, {
    id: r.profile_id,
    name: r.full_name,
    open_count: r.open_count,
    online: isOnline({ live: false, present: false, lastSeenAt: r.last_seen_at, now }),
    available: r.available,
  });
