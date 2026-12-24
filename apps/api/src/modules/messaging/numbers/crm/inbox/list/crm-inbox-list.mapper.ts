import {
  adWelcomeOf,
  crmInboxRowSchema,
  crmInboxTeamPersonSchema,
  isOnline,
  isUnsupportedMessage,
  messageNote,
  type CrmInboxRow,
  type CrmInboxTeamPerson,
  type MessageNote,
} from '@ab/shared';
import { asResponse } from '@/common/http/returns';
import { shownBody } from '@/common/infra/crm-history/crm-history-link';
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

type LastFacts = Pick<
  CrmInboxRow,
  | 'last_preview'
  | 'last_direction'
  | 'last_media_mime'
  | 'last_template_key'
  | 'last_note'
  | 'last_unsupported'
>;

/** Only an inbound row with no text, file or template can be Meta's «content never arrived». */
const blankInbound = (chat: CrmChatRow): boolean =>
  chat.last_direction === 'inbound' &&
  [chat.last_body, chat.last_media_mime, chat.last_template_key].every((v) => !v);

/** A noted message shows the note instead of its content: only the ad's own welcome text stays. */
const notedFacts = (chat: CrmChatRow, note: MessageNote) => ({
  last_note: note,
  last_preview: note === 'ad_welcome' ? adWelcomeOf(chat.last_payload) : null,
  last_media_mime: null,
  last_template_key: null,
  last_unsupported: false,
});

/** The last message's facts the client words as the chats list does (threads' markUnsupported). */
function lastFacts(chat: CrmChatRow): LastFacts {
  const direction = chat.last_direction ?? 'inbound';
  const note = messageNote({
    direction,
    deleted: chat.last_deleted,
    interactive_payload: chat.last_payload,
  });
  if (note) return { last_direction: direction, ...notedFacts(chat, note) };
  return {
    last_direction: direction,
    last_note: null,
    last_preview: previewOf(chat),
    last_media_mime: chat.last_media_mime,
    last_template_key: chat.last_template_key,
    last_unsupported: blankInbound(chat) && isUnsupportedMessage(chat.last_payload),
  };
}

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
    ...(chat ? lastFacts(chat) : { last_preview: null }),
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
