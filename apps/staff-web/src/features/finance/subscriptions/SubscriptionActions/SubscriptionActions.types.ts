import type { SubscriptionView } from '@/features/finance/subscriptions/api';

export interface SubscriptionHandlers {
  onPay: (s: SubscriptionView, kind: 'payment' | 'refund') => void;
  /** Pauses the student's whole course, not this package alone. */
  onPause: (s: SubscriptionView) => void;
  onResume: (s: SubscriptionView) => void;
  /** courses.pause */
  canPause: boolean;
  onCancel: (s: SubscriptionView) => void;
  onOpen: (studentId: string) => void;
}

export interface SubscriptionActionsProps {
  subscription: SubscriptionView;
  handlers: SubscriptionHandlers;
}
