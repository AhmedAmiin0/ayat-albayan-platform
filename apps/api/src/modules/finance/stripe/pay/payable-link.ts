import { effectiveLinkStatus } from '@ab/shared';
import { statusOf } from '@/modules/finance/stripe/links/payment-links.mapper';
import type { LinkRow } from '@/modules/finance/stripe/links/payment-links.repo';

/**
 * A link Checkout may open: it has a package, no async payment is pending, and it is still open
 * now. Anything else goes back to the platform's page, which says why.
 */
export function isPayableLink(
  link: LinkRow | null,
  now: Date,
): link is LinkRow & { subscription_id: string } {
  if (!link?.subscription_id || link.processing) return false;
  return (
    effectiveLinkStatus({ status: statusOf(link), expires_at: link.expires_at }, now) === 'open'
  );
}
