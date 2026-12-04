import type { ReceiptChoice } from '@/sales-subscribe/lib/transfer-form';

export interface ReceiptTarget {
  studentId: string;
  subscriptionId: string;
  bind?: { phone?: string };
}

export interface SalesReceiptFieldProps {
  /** The package's student (whose family chat is listed) and the package (where the copy goes). */
  target: ReceiptTarget;
  value: readonly ReceiptChoice[];
  onChange: (value: ReceiptChoice[]) => void;
}
