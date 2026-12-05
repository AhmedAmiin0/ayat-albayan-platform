import { View } from 'react-native';
import { t, useTheme, AppText, Ltr, money } from '@ab/mobile-kit';
import { AttachmentsViewer } from '@/core/ui/payment-files/AttachmentsViewer';
import { ReceiptViewer } from '@/core/ui/payment-files/ReceiptViewer';
import { AdminAmountEdit } from '@/payments/amount-edit/AdminAmountEdit';
import type { PaymentItemProps } from './PaymentItem.types';
import { usePaymentItem } from './use-payment-item';

export function PaymentItem({ payment }: PaymentItemProps) {
  const { color } = useTheme();
  const p = usePaymentItem(payment);
  return (
    <View style={{ gap: 4, paddingHorizontal: 16, paddingVertical: 12 }}>
      <View style={p.headStyle}>
        <AppText style={p.nameStyle}>{payment.student.name}</AppText>
        <AppText style={p.amountStyle}>
          {`${p.refund ? `${t.enums.paymentKind.refund} ` : ''}${money(payment.amount, payment.currency)}`}
        </AppText>
      </View>
      <Ltr style={{ ...p.small, alignSelf: 'flex-start' }}>{payment.student.code}</Ltr>
      <AppText style={p.small}>{p.line}</AppText>
      {payment.note ? <AppText style={p.small}>{payment.note}</AppText> : null}
      {p.invoiceOnly ? <ReceiptViewer payment={payment} /> : null}
      {p.files ? (
        <AttachmentsViewer
          path={`/payments/${payment.id}/attachments`}
          name={payment.student.name}
        />
      ) : null}
      {!p.files && !p.invoiceOnly ? (
        <AppText style={{ ...p.small, color: color.ink3 }}>{t.mobileMoney.noReceipt}</AppText>
      ) : null}
      <AdminAmountEdit payment={payment} />
    </View>
  );
}
