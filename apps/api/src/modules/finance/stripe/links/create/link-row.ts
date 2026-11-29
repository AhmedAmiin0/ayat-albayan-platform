import type { SubscriptionView } from '@ab/money';
import type { OpenUnpaidPackage } from '@ab/shared';
import { newLinkToken } from '@/modules/finance/stripe/links/link-ids';
import type { PaymentLinksRepo } from '@/modules/finance/stripe/links/payment-links.repo';
import type { LinkPackage, LinkTerms } from './link-row.types';

/** The payment_links row of a link on this package; renewal once another priced package exists. */
export function toLinkInsert(
  sub: LinkPackage,
  terms: LinkTerms,
): Parameters<PaymentLinksRepo['insert']>[0] {
  return {
    token: newLinkToken(),
    student_id: terms.input.studentId,
    subscription_id: sub.id,
    kind: terms.priced.some((id) => id !== sub.id) ? 'renewal' : 'new',
    package: sub.package,
    lessons: sub.lessons_total,
    duration: sub.duration,
    amount: terms.amount,
    reference_price: terms.reference,
    currency: sub.currency,
    created_by: terms.actorId,
    client_request_id: terms.input.clientRequestId,
    original_amount: terms.original?.amount ?? null,
    original_currency: terms.original?.currency ?? null,
  };
}

export function toOpenPackage(sub: SubscriptionView): OpenUnpaidPackage {
  return {
    id: sub.id,
    package: sub.package,
    duration: sub.duration,
    lessons_total: sub.lessons_total,
    starts_on: sub.starts_on,
    price: sub.price,
    currency: sub.currency,
  };
}
