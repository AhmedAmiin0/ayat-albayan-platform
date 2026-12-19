import type * as Notifications from 'expo-notifications';

/** A push the app shows while open: banner, notification list and sound. */
export const SHOWN_PUSH: Notifications.NotificationBehavior = {
  shouldShowBanner: true,
  shouldShowList: true,
  shouldPlaySound: true,
  shouldSetBadge: false,
};

/** A push the app keeps quiet while open (the call screen, or a kind the app does not show). */
export const QUIET_PUSH: Notifications.NotificationBehavior = {
  shouldShowBanner: false,
  shouldShowList: false,
  shouldPlaySound: false,
  shouldSetBadge: false,
};
