import { View } from 'react-native';
import { type, useTheme, AppText } from '@ab/mobile-kit';
import type { PaymentItemProps } from './PaymentItem.types';
import { usePaymentItem } from './use-payment-item';

/** One payment made to the teacher: amount, method, day, and how many lessons it covered. */
export function PaymentItem(props: PaymentItemProps) {
  const { color } = useTheme();
  const { amount, heard, voided, detail } = usePaymentItem(props);
  return (
    <View style={{ gap: 2, paddingHorizontal: 16, paddingVertical: 12 }}>
      <AppText
        accessibilityLabel={heard}
        style={{
          fontFamily: type.ui[700],
          fontSize: type.size.body,
          color: voided ? color.ink3 : color.ink,
          fontVariant: ['tabular-nums'],
          textDecorationLine: voided ? 'line-through' : 'none',
        }}
      >
        {amount}
      </AppText>
      {voided ? (
        <AppText style={{ fontFamily: type.ui[500], fontSize: type.size.xs, color: color.bad }}>
          {voided}
        </AppText>
      ) : null}
      <AppText style={{ fontFamily: type.ui[400], fontSize: type.size.xs, color: color.ink2 }}>
        {detail}
      </AppText>
    </View>
  );
}
