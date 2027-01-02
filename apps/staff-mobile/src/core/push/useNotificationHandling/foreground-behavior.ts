import { isSilentCall, QUIET_PUSH, SHOWN_PUSH } from '@ab/mobile-kit';
import type * as Notifications from 'expo-notifications';
import { isOnScreen } from '@/core/push/chat-push';
import type { PushTree } from '@/core/push/notification-route';

/** An admin push in the foreground still shows: banner, notification list and sound. */
export const FOREGROUND: Notifications.NotificationBehavior = SHOWN_PUSH;

/**
 * Every push shows, except a data-only lesson call and its cancel (the call screen rings) and a
 * message in the student's chat that is the screen in front (docs/31 §2).
 */
export function foregroundBehavior(
  { request: { content } }: Notifications.Notification,
  tree: PushTree,
): Notifications.NotificationBehavior {
  const isQuiet = isSilentCall(content) || isOnScreen(content.data, tree);
  return isQuiet ? QUIET_PUSH : FOREGROUND;
}
