import { View } from 'react-native';
import { t, FormLabel } from '@ab/mobile-kit';
import type { Receipt } from '@/core/lib/receipts/receipt';
import { PhotoButtons } from './PhotoButtons';
import { ReceiptThumb } from './ReceiptThumb';

interface ReceiptPickerProps {
  receipt: Receipt | null;
  onChange: (receipt: Receipt) => void;
}

/** R-MOB-02: over the bucket's 10 MB is refused before upload; optional for cash. */
export function ReceiptPicker({ receipt, onChange }: ReceiptPickerProps) {
  const m = t.payments.mobile;
  return (
    <View style={{ gap: 8 }}>
      <FormLabel>{t.payments.receipt}</FormLabel>
      {receipt ? <ReceiptThumb receipt={receipt} label={t.payments.receipt} /> : null}
      <PhotoButtons
        camera={receipt ? m.retake : m.takePhoto}
        library={m.pickPhoto}
        pdf={m.pickPdf}
        tooLarge={t.payments.error.receipt_too_large}
        onPicked={onChange}
      />
    </View>
  );
}
