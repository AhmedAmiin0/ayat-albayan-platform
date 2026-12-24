import { useReceiptPick } from '@/core/lib/receipts/use-receipt-pick';
import type { PhotoButtonsProps } from './PhotoButtons.types';

export function usePhotoButtons({ tooLarge, onPicked }: PhotoButtonsProps) {
  const { error, pick } = useReceiptPick(tooLarge, onPicked);
  return {
    error,
    pickCamera: () => pick('camera'),
    pickLibrary: () => pick('library'),
    pickPdf: () => pick('pdf'),
  };
}
