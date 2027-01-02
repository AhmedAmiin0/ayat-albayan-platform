import type { PaymentKind } from '@ab/catalog';
import type { SubscriptionView } from '@/features/finance/subscriptions/api';

export interface PackageHandlers {
  onPay: (s: SubscriptionView, kind: PaymentKind) => void;
  /** Pauses the student's whole course, not this package alone. */
  onPause: (s: SubscriptionView) => void;
  onResume: (s: SubscriptionView) => void;
  /** courses.pause */
  canPause: boolean;
  onCancel: (s: SubscriptionView) => void;
}

export interface PackageActionsProps extends PackageHandlers {
  sub: SubscriptionView;
}
