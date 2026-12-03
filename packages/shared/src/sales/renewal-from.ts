import type { SalesFamilyStudent } from './money-family.schemas';

/**
 * A child with a current package: a new package is its renewal and starts in full, so the form
 * offers no lessons used before (the API refuses them, used_before_on_renewal). Unknown (no child
 * picked, an older API) is not a renewal.
 */
export const isRenewalChild = (child?: Pick<SalesFamilyStudent, 'renewal_from'>): boolean =>
  (child?.renewal_from ?? null) !== null;
