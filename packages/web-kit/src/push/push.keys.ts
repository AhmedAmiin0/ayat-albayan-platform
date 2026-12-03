import { pathKey } from '@ab/client-core';

const notifications = pathKey('/notifications');

// The VAPID key sits outside ['notifications']: marking a row read never refetches it.
export const pushKeys = {
  notifications,
  notificationList: [...notifications, 'list'],
  webPushKey: ['web-push', 'key'] as const,
};
