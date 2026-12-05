import { ActivityIndicator, Image, Linking } from 'react-native';
import { t, shape, type, useTheme, AppText, Button } from '@ab/mobile-kit';
import { isPdfReceipt } from '@/core/ui/payment-files/receipt-file';
import type { ReceiptBodyProps } from './ReceiptBody.types';
import { useReceiptBody } from './use-receipt-body';

/** A spinner, the failure, a PDF button, or the whole image (contain, nothing cropped). */
export function ReceiptBody(props: ReceiptBodyProps) {
  const { color } = useTheme();
  const { file, url } = useReceiptBody(props);
  if (!props.open) return null;
  if (file.isError) {
    return (
      <AppText
        accessibilityRole="alert"
        style={{ fontFamily: type.ui[500], fontSize: type.size.sm, color: color.bad }}
      >
        {t.mobileMoney.receiptFailed}
      </AppText>
    );
  }
  if (!url) return <ActivityIndicator accessibilityLabel={t.common.loading} color={color.lapis} />;
  if (isPdfReceipt(props.payment, url)) {
    return (
      <Button
        variant="secondary"
        label={t.mobileMoney.openPdf}
        onPress={() => void Linking.openURL(url)}
      />
    );
  }
  return (
    <Image
      source={{ uri: url }}
      accessibilityLabel={t.mobileMoney.receiptA11y.replace(
        '{student}',
        props.payment.student.name,
      )}
      accessibilityIgnoresInvertColors
      resizeMode="contain"
      style={{
        width: '100%',
        height: 360,
        borderRadius: shape.radius.md,
        borderWidth: 1,
        borderColor: color.rule,
        backgroundColor: color.sunk,
      }}
    />
  );
}
