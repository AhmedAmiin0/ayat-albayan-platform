import type { SalesStudentSubscription } from '@ab/shared';

const isUnpaid = (sub: SalesStudentSubscription): boolean =>
  sub.status === 'unpaid' && (sub.part_paid?.paid ?? 0) === 0;

/** The package a card link can pay: unpaid and untouched (the server re-checks every refusal). */
export const unpaidPackageOf = (
  subscriptions: readonly SalesStudentSubscription[],
): SalesStudentSubscription | undefined => subscriptions.find(isUnpaid);
