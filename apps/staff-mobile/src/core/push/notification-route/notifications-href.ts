import type { PushTree } from './notification-route';

const NOTIFICATIONS: Record<PushTree, string> = {
  admin: '/more/notifications',
  teacher: '/teacher/today/notifications',
  sales: '/sales/more/notifications',
  assistant: '/assistant/more/notifications',
};

/** The bell's own screen in each tree (a stack screen, not a tab). */
export function notificationsHref(tree: PushTree): string {
  return NOTIFICATIONS[tree];
}
