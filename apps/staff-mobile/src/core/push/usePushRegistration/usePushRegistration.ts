import { teacherPageOn } from '@ab/settings';
import { useEffect } from 'react';
import {
  registerPush,
  t,
  useFullScreenAsk,
  useHolds,
  useLessonCallForeground,
  usePublicConfig,
} from '@ab/mobile-kit';
import { useInboxStore } from '@/inbox';
import { staffCallLink } from '@/core/push/lesson-call';
import type { PushTree } from '@/core/push/notification-route';
import { useNotificationHandling } from '@/core/push/useNotificationHandling';

const readsChats = (tree: PushTree, teacherChatsOn: boolean): boolean =>
  tree !== 'teacher' || teacherChatsOn;

/**
 * Mount once in each signed-in tree (app/(tabs)/_layout.tsx for admins, the teacher, sales and
 * assistant tabs), so every sign-in and every cold start registers this device, and pushes show in
 * the foreground and open this tree's screen when tapped. R-MOB-01, R-NOT-01. Registration needs
 * notifications.push, listed by /auth/me (a tree mounts only once it has loaded, docs/27 E2): no OS
 * prompt, no PUT, no error UI without it; a 403 if the grant is withdrawn meanwhile is swallowed by registerPush.
 */
export function usePushRegistration(tree: PushTree = 'admin'): void {
  useNotificationHandling(tree);
  useLessonCallForeground(staffCallLink);
  useFullScreenAsk();
  // The phone's message store (docs/43 43-7) for every tree that reads WhatsApp chats; a teacher
  // reads them only in the whatsapp chat mode (docs/71 Part 2).
  const chatsOn = teacherPageOn(usePublicConfig(), 'chats');
  useInboxStore(useHolds('inbox.read') && readsChats(tree, chatsOn));
  const allowed = useHolds('notifications.push');
  useEffect(() => {
    const { pushRationale: rationale, pushChannel: channel } = t.mobile;
    if (allowed) void registerPush({ rationale, channel });
  }, [allowed]);
}
