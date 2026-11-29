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
  /** One object per form (the step keeps it): the debounce settles on this very object. */
  pricing: SubscriptionPricing;
  onCreated: (link: PaymentLinkView) => Promise<void>;
}

export interface LinkAmountOpts {
  /** The amount typed counts only for the student, pricing and package it was typed for. */
  key: string;
  price: { reference: number; currency: string } | null;
  maxDiscountPct: number | null;
}
