import { round2 } from '@ab/core';
import type { StudentBalanceView, SubscriptionView } from '@ab/money';
import type { MutationStatus } from '@tanstack/react-query';
import { payablePackages } from './payment-form';

interface LastPayment {
  subscriptionId: string;
  amount: number;
  standing: number;
  status: MutationStatus;
}

/**
 * The package whose last payment failed or lost its answer, while its paid sum has not moved since:
 * a form opened again is about that one, so its press repeats the payment and starts no second one.
 */
export function resumedPackage(
  balance: StudentBalanceView,
  last: LastPayment | undefined,
): string | undefined {
  if (last?.status !== 'error') return undefined;
  const { subscriptionId, standing } = last;
  return payablePackages(balance).find((p) => p.id === subscriptionId && p.paid === standing)?.id;
}

/**
 * The last payment, had it no answer, once its package says that so much more is paid. It may be
 * that one or a colleague's, which only the student's payments can tell. When it settled the
 * package, the form stands on the next one.
 */
export function paidMoreSince<TPayment extends LastPayment>(
  { packages }: StudentBalanceView,
  last: TPayment | undefined,
): TPayment | undefined {
  if (last?.status !== 'error') return undefined;
  const { subscriptionId, standing, amount } = last;
  const counted = ({ id, paid }: SubscriptionView) =>
    id === subscriptionId && paid === round2(standing + amount);
  return packages.some(counted) ? last : undefined;
}
