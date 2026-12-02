import type Stripe from 'stripe';
import type { LinkRow } from '@/modules/finance/stripe/links/payment-links.repo';

interface Money {
  amount: number;
  currency: string;
}

export interface CardPaid {
  subscriptionId: string;
  sessionId: string;
  money: Money;
  eventAt: number;
}

export interface Refused {
  session: Stripe.Checkout.Session;
  link: LinkRow;
  money: Money;
}
