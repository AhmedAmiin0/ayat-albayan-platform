import { channelMessageKindOf, sliceCodePoints } from '@ab/shared';
import { maskBody } from '@/common/rules/phone-mask';
import { ar } from '@/common/infra/i18n/server-text';
import type { ChannelMessageRow } from '@/modules/teaching/student-channels/channel.repo';

/** The push and bell row quote this much of the message. */
const PREVIEW = 80;

/**
 * The start of a message, without a number that the limit would cut in two: the piece left of it
 * no longer reads as a phone, so a teacher's copy would show its digits. The cut goes back until
 * its mask is what the whole message's mask starts with.
 */
function startOf(body: string): string {
  const masked = maskBody(body);
  let length = PREVIEW;
  let start = sliceCodePoints(body, length);
  while (!masked.startsWith(maskBody(start))) {
    length -= 1;
    start = sliceCodePoints(body, length);
  }
  return start;
}

/** A message in a push or bell row: its text, else what it carries. */
export function previewOf(row: Pick<ChannelMessageRow, 'body' | 'kind'>): string {
  const text = startOf(row.body);
  return text === '' ? ar.studentChannel.kinds[channelMessageKindOf(row.kind)] : text;
}
