import { useReceiptUrl } from '@/core/lib/money/money-reads';
import type { ReceiptBodyProps } from './ReceiptBody.types';

export function useReceiptBody({ payment, open }: ReceiptBodyProps) {
  const file = useReceiptUrl(payment.id, open);
  return { file, url: file.data?.url };
}
