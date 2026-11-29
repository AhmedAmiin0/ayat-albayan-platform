import type { SubscriptionView } from '@ab/money';
import type { PaymentLinkCreate } from '@ab/shared';
import { newLinkToken } from './link-ids';
import type { PaymentLinksRepo } from './payment-links.repo';

type LinkInput = Pick<PaymentLinkCreate, 'studentId' | 'amount' | 'clientRequestId'>;
type LinkPackage = Pick<
  SubscriptionView,
  'id' | 'package' | 'lessons_total' | 'duration' | 'currency'
>;

interface LinkRowContext {
  priced: readonly string[];
  reference: number;
  userId: string;
}

/**
 * The payment_links row for a new package. A retry that replays its own orphan package (the
 * link insert failed) must not count it as a renewal, so `priced` is read before the create.
 */
export function toLinkInsert(
  input: LinkInput,
  sub: LinkPackage,
  ctx: LinkRowContext,
): Parameters<PaymentLinksRepo['insert']>[0] {
  return {
    token: newLinkToken(),
    student_id: input.studentId,
    subscription_id: sub.id,
    kind: ctx.priced.some((id) => id !== sub.id) ? 'renewal' : 'new',
    package: sub.package,
    lessons: sub.lessons_total,
    duration: sub.duration,
    amount: input.amount,
    reference_price: ctx.reference,
    currency: sub.currency,
    created_by: ctx.userId,
    client_request_id: input.clientRequestId,
  };
}
