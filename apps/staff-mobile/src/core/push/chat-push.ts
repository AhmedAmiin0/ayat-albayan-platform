import { isOpenChatPush, refreshOnChatPush, showNewestOnChatTap } from '@ab/mobile-kit';
import type { QueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import type { PushTree } from './notification-route';

/** The trees whose people write in students' chats (docs/31 §2): each reads them by its name. */
const chatTree = z.enum(['teacher', 'sales']);

/** The message a push is about is already on the screen of this tree. */
export function isOnScreen(data: unknown, tree: PushTree): boolean {
  const audience = chatTree.safeParse(tree).data;
  return audience !== undefined && isOpenChatPush(data, audience);
}

/** A family's message arrived: this tree's view of that chat is read again. */
export function refreshChats(client: QueryClient, tree: PushTree, data: unknown): void {
  const audience = chatTree.safeParse(tree).data;
  if (audience) refreshOnChatPush(client, data, audience);
}

/** A tapped message of a chat this tree has open already: that chat goes to its newest message. */
export function showNewestMessage(tree: PushTree, data: unknown): void {
  const audience = chatTree.safeParse(tree).data;
  if (audience) showNewestOnChatTap(data, audience);
}
