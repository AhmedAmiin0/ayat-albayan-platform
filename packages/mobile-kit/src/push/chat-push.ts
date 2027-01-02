import { anyPushKindSchema } from '@ab/catalog';
import {
  type ChannelAudience,
  channelKeys,
  type ChannelRef,
  isThreadLive,
  showNewest,
} from '@ab/client-core';
import type { QueryClient } from '@tanstack/react-query';
import { z } from 'zod';

const chatPush = z.object({ kind: anyPushKindSchema.extract(['channel_message']) });
const childChatPush = chatPush.extend({ studentId: z.uuid() });

/** Someone wrote in a student's chat (docs/31 §2 item 7). */
export const isChatPush = (data: unknown): boolean => chatPush.safeParse(data).success;

/** The chat that push is about, as this reader opens it. */
function chatOf(data: unknown, audience: ChannelAudience): ChannelRef | null {
  const push = childChatPush.safeParse(data).data;
  return push ? { audience, studentId: push.studentId } : null;
}

/**
 * The message is already on the screen: the phone joins a chat's socket only while that chat is
 * in front. With the socket down the answer is no, so the push shows rather than goes missing.
 */
export function isOpenChatPush(data: unknown, audience: ChannelAudience): boolean {
  const chat = chatOf(data, audience);
  return chat !== null && isThreadLive(chat);
}

/** Received with the app open: that chat and its unread mark are read again, not at their poll. */
export function refreshOnChatPush(
  client: QueryClient,
  data: unknown,
  audience: ChannelAudience,
): void {
  const chat = chatOf(data, audience);
  const stale = chat ? channelKeys.newMessage(chat) : [];
  for (const queryKey of stale) void client.invalidateQueries({ queryKey });
}

/** Its notice was tapped: that chat, open already, goes to its newest message. */
export function showNewestOnChatTap(data: unknown, audience: ChannelAudience): void {
  const chat = chatOf(data, audience);
  if (chat) showNewest(chat);
}
