import type { SalesChatReceipt } from '@ab/shared';
import type { Receipt } from '@/core/lib/receipts/receipt';
import type { ReceiptTarget } from '@/sales-subscribe/components/SalesReceiptField/SalesReceiptField.types';

export interface ReceiptAddProps {
  target: ReceiptTarget;
  browsing: boolean;
  /** The chat message whose copy is under way. */
  busyId: string | undefined;
  onToggle: () => void;
  onPick: (item: SalesChatReceipt) => void;
  onPhoto: (receipt: Receipt) => void;
}
