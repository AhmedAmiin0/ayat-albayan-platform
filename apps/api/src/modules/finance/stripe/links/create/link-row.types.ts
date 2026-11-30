import type { SubscriptionView } from '@ab/money';
import type { PaymentLinkCreate } from '@ab/shared';

/** The package fields a link copies. */
export type LinkPackage = Pick<
  SubscriptionView,
  'id' | 'package' | 'duration' | 'lessons_total' | 'currency'
>;

/** What the link adds to its package: who asked, the amount and its reference price. */
export interface LinkTerms {
  input: Pick<PaymentLinkCreate, 'studentId' | 'clientRequestId'>;
  /** The agreed amount in the package's currency. */
  amount: number;
  actorId: string;
  reference: number;
  /** The student's priced, not cancelled packages: another one makes the link a renewal. */
  priced: readonly string[];
  /** What the family was quoted when the card charges its SAR equivalent. */
  original?: { amount: number; currency: string } | null;
}

/** The price and currency an agreed amount is checked against. */
export interface LinkPrice {
  reference: number;
  currency: string;
}
