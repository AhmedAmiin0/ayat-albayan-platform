import type { OpenUnpaidPackage, PaymentLinkView } from '@ab/shared';
import type { LinkablePackage } from './PackagePayLink.types';

const isUnpaid = (sub: LinkablePackage): boolean =>
  sub.status === 'unpaid' && (sub.part_paid?.paid ?? 0) === 0;

/** The package a card link can pay: unpaid and untouched (the server re-checks every refusal). */
export const unpaidPackageOf = (
  subscriptions: readonly LinkablePackage[],
): LinkablePackage | undefined => subscriptions.find(isUnpaid);

/** The quote's open package that is this unpaid one: the only one a card link may pay. */
export const payableOf = (
  quote: { open_packages: readonly OpenUnpaidPackage[] } | undefined,
  unpaid: LinkablePackage | undefined,
): OpenUnpaidPackage | undefined => quote?.open_packages.find((p) => p.id === unpaid?.id);

/** The link the family can still pay for this package: the server refuses a second one. */
export const openLinkOf = (
  links: readonly PaymentLinkView[] | undefined,
  unpaid: LinkablePackage | undefined,
): PaymentLinkView | null =>
  links?.find((l) => l.status === 'open' && l.subscription_id === unpaid?.id) ?? null;

/** The card link is offered for her own student's untouched unpaid package, with Stripe on. */
export const wantsLink = (on: { stripe: boolean; mine: boolean; unpaid: unknown }): boolean =>
  on.stripe && on.mine && on.unpaid !== undefined;

interface LinkBlock {
  wanted: boolean;
  open: unknown;
  busy: boolean;
  link: unknown;
}

/**
 * The block stays while a link is being made and once it exists: the refreshed quote no longer
 * lists a package that has an open link.
 */
export const showsLink = (on: LinkBlock): boolean =>
  on.busy || on.link !== null || (on.wanted && on.open !== undefined);
