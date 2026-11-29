import type { PaymentLinkCreate } from '@ab/shared';
import type { ExistingLinkPackage } from './link-target.types';

/**
 * The contract still asks for pricing, but with a subscriptionId the API builds no package and
 * ignores it; the link is for the package as it is, at its own price and currency.
 */
export const EXISTING_LINK_PRICING = { tier: 'weekly', duration: 30, discount: 0 } as const;

/** The create body of a card link that pays this existing unpaid package. */
export function existingLinkBody(
  pkg: ExistingLinkPackage,
  clientRequestId: string,
): PaymentLinkCreate {
  return {
    studentId: pkg.studentId,
    subscriptionId: pkg.id,
    pricing: EXISTING_LINK_PRICING,
    amount: pkg.price,
    currency: pkg.currency,
    clientRequestId,
  };
}
