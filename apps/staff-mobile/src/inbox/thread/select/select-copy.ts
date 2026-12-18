import { copyMessages, quoteKindOf, type CopyMessage, type MessageView } from '@ab/shared';
import type { ClockOptions } from '@ab/time';
import { t } from '@ab/mobile-kit';

/** The preview word for our own message ends with a colon; the copy heads it without one. */
const you = (): string => t.inbox.you.replace(/:\s*$/, '');

const senderOf = (m: MessageView, contact: string): string =>
  m.direction === 'outbound' ? (m.sender_name ?? you()) : contact;

/** A file without a caption is copied as the word for its kind (inbox.media). */
const textOf = (m: MessageView): string =>
  m.body?.trim() ? m.body : t.inbox.media[quoteKindOf(m.media_mime) ?? 'other'];

const lineOf = (m: MessageView, contact: string): CopyMessage => ({
  sender: senderOf(m, contact),
  at: m.created_at,
  kind: 'text',
  text: textOf(m),
});

/** The picked messages, found in the chat's loaded pages; one missing is left out. */
export const pickedOf = (all: readonly MessageView[], ids: readonly string[]): MessageView[] =>
  all.filter((m) => ids.includes(m.id));

export function selectionText(
  picked: readonly MessageView[],
  input: { contact: string; clock: ClockOptions },
): string {
  const lines = picked.map((m) => lineOf(m, input.contact));
  return copyMessages(lines, { clock: input.clock, mediaLabel: t.inbox.media.other });
}
