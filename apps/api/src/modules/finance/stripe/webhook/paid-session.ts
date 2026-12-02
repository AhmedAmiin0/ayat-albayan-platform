import { fromStripeAmount } from '@ab/shared';
import type Stripe from 'stripe';
import { uuidFor } from '@/modules/finance/stripe/links/link-ids';
import type { CardPaid } from './paid-session.types';

type SessionMoney = Pick<Stripe.Checkout.Session, 'amount_total' | 'currency'>;
type SessionRef = Pick<Stripe.Checkout.Session, 'client_reference_id' | 'metadata'>;

/** The session's amount in its currency (upper case), the link's currency when Stripe sent none. */
export function sessionMoney(session: SessionMoney, fallbackCurrency: string) {
  const currency = (session.currency ?? fallbackCurrency).toUpperCase();
  return { amount: fromStripeAmount(session.amount_total ?? 0, currency), currency };
}

/** Our session: a link was found, or the session names one of ours. */
export function isOurSession(session: SessionRef, link: object | null): boolean {
  return [link, session.client_reference_id, session.metadata?.payment_link_id].some(Boolean);
}

/** The bell text of money Stripe took for a link or package that is gone. */
export function orphanText(session: SessionMoney & { id: string }): string {
  const currency = session.currency ?? '';
  const amount = fromStripeAmount(session.amount_total ?? 0, currency);
  return `${amount} ${currency.toUpperCase()} (${session.id})`;
}

/** A student nobody brought, whose only priced package (if any) is this one. */
export function isUnbrought(
  student: { broughtBy: string | null; priced: string[] } | null,
  subscriptionId: string | null,
): boolean {
  return student?.broughtBy === null && student.priced.every((id) => id === subscriptionId);
}

export const idOf = (v: string | { id: string } | null): string | null =>
  typeof v === 'string' ? v : (v?.id ?? null);

/** paid_at: when Stripe says it happened, never in the future. */
export const pastIso = (unixSeconds: number, now = new Date()): string =>
  new Date(Math.min(unixSeconds * 1000, now.getTime())).toISOString();

/** The card payment of a paid session; its request id makes Stripe's retries replay it. */
export function cardPayment(p: CardPaid) {
  return {
    subscriptionId: p.subscriptionId,
    ...p.money,
    kind: 'payment' as const,
    method: 'card' as const,
    paidAt: pastIso(p.eventAt),
    note: `Stripe ${p.sessionId}`,
    clientRequestId: uuidFor(p.sessionId),
  };
}
