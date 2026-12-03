import type { MyPaymentRow } from '@ab/money';
import { t, type, useTheme, isolate } from '@ab/mobile-kit';
import { instantDay } from '@/core/lib/money/format';
import { useViewerTz } from '@/core/lib/clock';

export function useMyPaymentItem(payment: MyPaymentRow) {
  const tz = useViewerTz();
  const { color } = useTheme();
  return {
    line: [
      t.enums.paymentKind[payment.kind],
      t.enums.paymentMethod[payment.method],
      instantDay(payment.paid_at, tz),
    ].join(' · '),
    note: payment.note ? `${t.assistantPortal.payments.note}: ${isolate(payment.note)}` : null,
    small: {
      fontFamily: type.ui[400],
      fontSize: type.size.xs,
      lineHeight: type.lineHeight(type.size.xs),
      color: color.ink2,
    },
    nameStyle: {
      flexShrink: 1,
      fontFamily: type.ui[600],
      fontSize: type.size.body,
      color: color.ink,
    },
    amountStyle: {
      fontFamily: type.ui[700],
      fontSize: type.size.body,
      color: color.ink,
      fontVariant: ['tabular-nums' as const],
    },
  };
}
