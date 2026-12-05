import { View } from 'react-native';
import { Button } from '@ab/mobile-kit';
import { ReceiptBody } from './ReceiptBody';
import type { ReceiptViewerProps } from './ReceiptViewer.types';
import { useReceiptViewer } from './use-receipt-viewer';

/** Signed URL only when opened; PDFs open via Linking to avoid a new native module. */
export function ReceiptViewer({ payment }: ReceiptViewerProps) {
  const v = useReceiptViewer();
  return (
    <View style={{ gap: 8 }}>
      <Button
        variant="secondary"
        label={v.label}
        accessibilityLabel={`${v.label} · ${payment.student.name}`}
        onPress={v.toggle}
      />
      <ReceiptBody payment={payment} open={v.open} />
    </View>
  );
}
