import { usePackageSave } from '@ab/client-core';
import type { SubscriptionPricing } from '@ab/money';
import type { SalesMoneySubscriptionView } from '@ab/shared';
import { useQueryClient } from '@tanstack/react-query';
import {
  createSalesSubscription,
  refreshAfterSalesWrite,
  type SalesSubscriptionBody,
} from '@/features/sales/sales-money/api';
import { heldClose } from '@/features/sales/sales-money/held-close';

type SalesPackage = Omit<SalesSubscriptionBody, 'clientRequestId'>;

interface SalesSaveOptions {
  studentId: string;
  pricing: SubscriptionPricing | null;
  onClose: () => void;
  onSaved: (sub: SalesMoneySubscriptionView) => void;
}

/**
 * The bank-transfer save (R-ASST-01): one package of the student for an open form, whatever is
 * changed in it before the server has answered; then the flow continues with that package.
 */
export function useSalesSave({ studentId, pricing, onClose, onSaved }: SalesSaveOptions) {
  const client = useQueryClient();
  const save = usePackageSave<SalesPackage, SalesMoneySubscriptionView>({
    target: `sales-package ${studentId}`,
    standing: JSON.stringify(pricing),
    makeId: () => crypto.randomUUID(),
    save: (input, clientRequestId) => createSalesSubscription({ ...input, clientRequestId }),
    effects: { onSettled: () => void refreshAfterSalesWrite(client) },
    onAnswer: onSaved,
  });
  return { ...save, close: heldClose(save.saving, onClose) };
}
