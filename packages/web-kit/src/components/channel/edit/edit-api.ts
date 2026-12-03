import {
  apiErrorCode,
  channelEditError,
  channelWriterOf,
  type ChannelEditError,
  type ChannelRef,
} from '@ab/client-core';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { channelCalls, channelWrites } from '@ab/web-kit/components/channel/api';

// PATCH and DELETE of a channel message; the API checks every rule.

interface MessageRef extends ChannelRef {
  messageId: string;
}

export const editChannelMessage = ({ audience, ...ask }: MessageRef & { body: string }) =>
  channelWrites[channelWriterOf(audience)].edit(ask);

export const deleteChannelMessage = ({ audience, ...ask }: MessageRef) =>
  channelCalls[audience].remove(ask);

/** The chat's own refusals: a read-only seat (403) and a closed channel (409). */
const THREAD_REFUSALS = ['channel_read_only', 'channel_not_open'] as const;
type ThreadRefusal = (typeof THREAD_REFUSALS)[number];
const threadRefusal = (code: string | undefined): ThreadRefusal | null =>
  THREAD_REFUSALS.find((c) => c === code) ?? null;

/**
 * The API's refusal in words (a closed window, not yours, already deleted, a read-only seat, a
 * closed chat); else «try again».
 */
export function editProblem(e: unknown): string {
  const code = apiErrorCode(e) ?? undefined;
  const known = channelEditError(code) ?? threadRefusal(code);
  const errors: Readonly<Record<ChannelEditError | ThreadRefusal, string>> =
    t.studentChannel.actions.errors;
  return known ? errors[known] : t.studentChannel.actions.failed;
}
