import type { Receipt } from '@/core/lib/receipts/receipt';

export interface ReceiptThumbProps {
  receipt: Receipt;
  /** Names a photo, and a PDF that came without a name. */
  label: string;
  /** Beside a line that already says which file it is. */
  small?: boolean;
}
