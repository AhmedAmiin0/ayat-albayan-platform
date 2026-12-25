import { usePackageSave } from '@ab/client-core';
import type { SalesFamilyStudent, SalesMoneySubscriptionView } from '@ab/shared';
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
  /** The student as the family lists it now, with its open packages. */
  child: SalesFamilyStudent | undefined;
  onClose: () => void;
  onSaved: (sub: SalesMoneySubscriptionView) => void;
}

/**
 * The bank-transfer save (R-ASST-01): one package of the student until the save has its answer,
 * whatever is changed in the form; one opened when the family shows that package sells its own.
 * The flow continues with the package that was asked for, never with an `earlier` one.
 */
export function useSalesSave({ studentId, child, onClose, onSaved }: SalesSaveOptions) {
  const client = useQueryClient();
  const save = usePackageSave<SalesPackage, SalesMoneySubscriptionView>({
    target: `sales-package ${studentId}`,
    standing: (child?.open ?? []).map(({ id }) => id).join(),
    makeId: () => crypto.randomUUID(),
    save: (input, clientRequestId) => createSalesSubscription({ ...input, clientRequestId }),
    effects: { onSettled: () => void refreshAfterSalesWrite(client) },
    onAnswer: onSaved,
  });
  return { ...save, close: heldClose(save.saving, onClose) };
}
