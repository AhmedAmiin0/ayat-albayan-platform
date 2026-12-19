import { isSilentCall } from '@ab/mobile-kit';
import type * as Notifications from 'expo-notifications';

/** An admin push in the foreground still shows: banner, notification list and sound. */
export const FOREGROUND: Notifications.NotificationBehavior = {
  shouldShowBanner: true,
  shouldShowList: true,
  shouldPlaySound: true,
  shouldSetBadge: false,
};

const QUIET: Notifications.NotificationBehavior = {
  shouldShowBanner: false,
  shouldShowList: false,
  shouldPlaySound: false,
  shouldSetBadge: false,
};

/** Every push shows, except a data-only lesson call and its cancel: the call screen rings. */
export const foregroundBehavior = (
  n: Notifications.Notification,
): Notifications.NotificationBehavior => (isSilentCall(n.request.content) ? QUIET : FOREGROUND);
