import type { TeacherPaymentView } from '@ab/money';
import { View } from 'react-native';
import { t, type, useTheme, AppText } from '@ab/mobile-kit';
import { instantDay } from '@/core/lib/money/format';
import { egp } from '@/earnings/lib/format';
import { useViewerTz } from '@/core/lib/clock';

const coversText = (p: TeacherPaymentView): string =>
  p.payout_id
    ? t.earnings.fromPayout
    : t.earnings.paymentSessions.replace('{count}', String(p.sessions));

const reasonText = (reason: string | null): string =>
  reason ? t.finance.voided.replace('{reason}', reason) : t.finance.voidedColumn;

/** A voided payment as it is heard and as it is read; null for one that counts. */
const voidedText = (p: TeacherPaymentView) =>
  p.voided_at ? { heard: t.finance.voidedColumn, read: reasonText(p.void_reason) } : null;

/** One payment made to the teacher: amount, method, day, and how many lessons it covered. */
export function PaymentItem({ payment }: { payment: TeacherPaymentView }) {
  const tz = useViewerTz();
  const { color } = useTheme();
  const amount = egp(payment.amount);
  const voided = voidedText(payment);
  const method = t.enums.paymentMethod[payment.method];
  const detail = [method, instantDay(payment.paid_at, tz), coversText(payment), payment.note]
    .filter(Boolean)
    .join(' · ');
  return (
    <View style={{ gap: 2, paddingHorizontal: 16, paddingVertical: 12 }}>
      <AppText
        accessibilityLabel={[amount, voided?.heard].filter(Boolean).join(t.common.listSeparator)}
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
          {voided.read}
        </AppText>
      ) : null}
      <AppText style={{ fontFamily: type.ui[400], fontSize: type.size.xs, color: color.ink2 }}>
        {detail}
      </AppText>
    </View>
  );
}
