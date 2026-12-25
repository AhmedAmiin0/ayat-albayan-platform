import type { StudentBalanceView } from '@ab/money';
import type { MutationStatus } from '@tanstack/react-query';
import { payablePackages } from './payment-form';

interface LastPayment {
  subscriptionId: string;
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
