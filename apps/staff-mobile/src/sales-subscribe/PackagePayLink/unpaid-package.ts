import type { OpenUnpaidPackage, SalesStudentSubscription } from '@ab/shared';

const isUnpaid = (sub: SalesStudentSubscription): boolean =>
  sub.status === 'unpaid' && (sub.part_paid?.paid ?? 0) === 0;

/** The package a card link can pay: unpaid and untouched (the server re-checks every refusal). */
export const unpaidPackageOf = (
  subscriptions: readonly SalesStudentSubscription[],
): SalesStudentSubscription | undefined => subscriptions.find(isUnpaid);

/** The quote's open package that is this unpaid one: the only one a card link may pay. */
export const payableOf = (
  quote: { open_packages: readonly OpenUnpaidPackage[] } | undefined,
  unpaid: SalesStudentSubscription | undefined,
): OpenUnpaidPackage | undefined => quote?.open_packages.find((p) => p.id === unpaid?.id);

/** The card link is offered for her own student's untouched unpaid package, with Stripe on. */
export const wantsLink = (on: { stripe: boolean; mine: boolean; unpaid: unknown }): boolean =>
  on.stripe && on.mine && on.unpaid !== undefined;
