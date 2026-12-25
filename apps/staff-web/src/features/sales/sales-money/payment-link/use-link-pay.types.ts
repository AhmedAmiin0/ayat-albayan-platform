import type { PaymentLinkCreate, PaymentLinkView } from '@ab/shared';
import type { SubscriptionPricing } from '@ab/money';

/** What the subscribe step adds: the start day, the used lessons, the teacher (API: the kind). */
export type LinkExtra = Omit<
  PaymentLinkCreate,
  'studentId' | 'pricing' | 'amount' | 'currency' | 'clientRequestId' | 'kind' | 'subscriptionId'
>;

export interface LinkPayOpts {
  /** Empty while online payment is not picked: nothing is asked. */
  studentId: string;
  /** One object per form: the debounce settles on it; null = no length chosen, nothing is asked. */
  pricing: SubscriptionPricing | null;
  onCreated: (link: PaymentLinkView) => Promise<void>;
}

export interface LinkAmountOpts {
  /** The amount typed counts only for the student, pricing and package it was typed for. */
  key: string;
  price: { reference: number; currency: string } | null;
  maxDiscountPct: number | null;
}
