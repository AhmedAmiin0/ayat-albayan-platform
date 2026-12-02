import type {
  NotificationAudience,
  NotificationEntryView,
  NotificationsOverview,
  RulePatchInput,
} from '@ab/shared';

export interface NotificationRuleCalls {
  overview: () => Promise<NotificationsOverview>;
  update: (input: { key: string; body: RulePatchInput }) => Promise<NotificationEntryView>;
}

export interface AudienceCount {
  audience: NotificationAudience;
  label: string;
  on: number;
  off: number;
}
