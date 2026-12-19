import { formatPhone } from '@ab/core';
import type { CopyMessage, MessageView } from '@ab/shared';
import { t } from '@ab/web-kit';
import { mediaKind } from '@/features/messaging/inbox/format';

interface Chat {
  name: string | null;
  phone: string;
}

/** Theirs under the chat's name (its number when unnamed), ours under who sent it. */
const senderOf = (m: MessageView, chat: Chat): string =>
  m.direction === 'inbound'
    ? (chat.name ?? formatPhone(chat.phone))
    : (m.sender_name ?? t.inbox.reply.you);

/** A file with no caption is copied as its kind in words (photo, document). */
const textOf = (m: MessageView): string =>
  m.body?.trim() ? m.body : t.inbox.media[mediaKind(m.media_mime)];

/** One picked bubble for copyMessages. */
export const copyOf = (m: MessageView, chat: Chat): CopyMessage => ({
  sender: senderOf(m, chat),
  at: m.created_at,
  kind: m.body?.trim() ? 'text' : 'media',
  text: textOf(m),
});
