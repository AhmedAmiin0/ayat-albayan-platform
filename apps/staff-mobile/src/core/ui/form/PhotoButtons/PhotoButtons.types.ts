import type { Receipt } from '@/core/lib/receipts/receipt';

export interface PhotoButtonsProps {
  camera: string;
  library: string;
  pdf: string;
  /** Said when the file is over the bucket's limit. */
  tooLarge: string;
  onPicked: (receipt: Receipt) => void;
}
