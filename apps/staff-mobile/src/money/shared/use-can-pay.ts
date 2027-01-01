import { useHolds } from '@ab/mobile-kit';
import { useTabOpen } from '@/core/auth/use-tab-open';

/** May this row open the payment form? It stands in the Students tab and asks payments.write. */
export function useCanPay(): boolean {
  const tabOpen = useTabOpen('students');
  return useHolds('payments.write') && tabOpen;
}
