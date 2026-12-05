import type { MyPaymentRow } from '@ab/money';
import { View } from 'react-native';
import { AppText, Ltr, money } from '@ab/mobile-kit';
import { AttachmentsViewer } from '@/core/ui/payment-files/AttachmentsViewer';
import { hasAttachments } from '@/core/ui/payment-files/receipt-file';
import { SalesAmountEdit } from '@/payments';
import { useMyPaymentItem } from './use-my-payment-item';

export function MyPaymentItem({ payment }: { payment: MyPaymentRow }) {
  const p = useMyPaymentItem(payment);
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
        <AppText style={p.nameStyle}>{payment.student.name}</AppText>
        <AppText style={p.amountStyle}>{money(payment.amount, payment.currency)}</AppText>
      </View>
      <Ltr style={{ ...p.small, alignSelf: 'flex-start' }}>{payment.student.code}</Ltr>
      <AppText style={p.small}>{p.line}</AppText>
      {p.note ? <AppText style={p.small}>{p.note}</AppText> : null}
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
