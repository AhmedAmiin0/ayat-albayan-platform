import { useQuery } from '@tanstack/react-query';
import { financeFileKeys } from '@/features/finance/keys';
import { receiptUrl } from '@/features/finance/teacher-earnings/api';
import type { ReceiptDialogProps } from './ReceiptDialog.types';

export function useReceiptDialog({ scope, payment }: ReceiptDialogProps) {
  return useQuery({
    queryKey: financeFileKeys.teacherReceipt(payment.id),
    queryFn: () => receiptUrl(scope, payment.id),
    staleTime: 30 * 60_000,
  });
}
