import { isSilentCall, QUIET_PUSH, SHOWN_PUSH } from '@ab/mobile-kit';
import type * as Notifications from 'expo-notifications';

/** An admin push in the foreground still shows: banner, notification list and sound. */
export const FOREGROUND: Notifications.NotificationBehavior = SHOWN_PUSH;

/** Every push shows, except a data-only lesson call and its cancel: the call screen rings. */
export const foregroundBehavior = (
  n: Notifications.Notification,
): Notifications.NotificationBehavior =>
  isSilentCall(n.request.content) ? QUIET_PUSH : FOREGROUND;
