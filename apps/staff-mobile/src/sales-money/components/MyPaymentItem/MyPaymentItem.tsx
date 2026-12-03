import type { MyPaymentRow } from '@ab/money';
import { View } from 'react-native';
import { t, type, useTheme, AppText, isolate, Ltr, money } from '@ab/mobile-kit';
import { AttachmentsViewer, hasAttachments } from '@/money';
import { instantDay } from '@/core/lib/money/format';
import { useViewerTz } from '@/core/lib/clock';
import { SalesAmountEdit } from '@/payments';

export function MyPaymentItem({ payment }: { payment: MyPaymentRow }) {
  const tz = useViewerTz();
  const { color } = useTheme();
  const small = {
    fontFamily: type.ui[400],
    fontSize: type.size.xs,
    lineHeight: type.lineHeight(type.size.xs),
    color: color.ink2,
  };
  const line = [
    t.enums.paymentKind[payment.kind],
    t.enums.paymentMethod[payment.method],
    instantDay(payment.paid_at, tz),
  ].join(' · ');
  return (
    <View style={{ gap: 4, paddingHorizontal: 16, paddingVertical: 12 }}>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 8,
        }}
      >
        <AppText
          style={{
            flexShrink: 1,
            fontFamily: type.ui[600],
            fontSize: type.size.body,
            color: color.ink,
          }}
        >
          {payment.student.name}
        </AppText>
        <AppText
          style={{
            fontFamily: type.ui[700],
            fontSize: type.size.body,
            color: color.ink,
            fontVariant: ['tabular-nums'],
          }}
        >
          {money(payment.amount, payment.currency)}
        </AppText>
      </View>
      <Ltr style={{ ...small, alignSelf: 'flex-start' }}>{payment.student.code}</Ltr>
      <AppText style={small}>{line}</AppText>
      {payment.note ? (
        <AppText
          style={small}
        >{`${t.assistantPortal.payments.note}: ${isolate(payment.note)}`}</AppText>
      ) : null}
      {hasAttachments(payment) ? (
        <AttachmentsViewer
          path={`/sales/me/payments/${payment.id}/attachments`}
          name={payment.student.name}
        />
      ) : null}
      <SalesAmountEdit payment={payment} />
    </View>
  );
}
