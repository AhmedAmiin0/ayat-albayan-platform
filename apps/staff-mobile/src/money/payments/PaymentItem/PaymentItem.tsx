import type { PaymentView } from '@ab/money';
import { View } from 'react-native';
import { t, type, useTheme, AppText, Ltr, money } from '@ab/mobile-kit';
import { instantDay } from '@/core/lib/money/format';
import { AttachmentsViewer } from '@/core/ui/payment-files/AttachmentsViewer';
import { hasAttachments } from '@/core/ui/payment-files/receipt-file';
import { ReceiptViewer } from '@/core/ui/payment-files/ReceiptViewer';
import { useViewerTz } from '@/core/lib/clock';
import { AdminAmountEdit } from '@/payments';

/** A booking invoice standing in for a receipt has its own viewer. */
const isInvoiceOnly = (p: PaymentView): boolean => p.invoice_id !== null && p.receipt_path === null;

export function PaymentItem({ payment }: { payment: PaymentView }) {
  const tz = useViewerTz();
  const { color } = useTheme();
  const refund = payment.kind === 'refund';
  const invoiceOnly = isInvoiceOnly(payment);
  const files = hasAttachments(payment);
  const line = [
    t.enums.paymentMethod[payment.method],
    instantDay(payment.paid_at, tz),
    payment.recorded_by ? t.payments.recordedBy.replace('{name}', payment.recorded_by.full_name) : null,
  ]
    .filter(Boolean)
    .join(' · ');
  const small = { fontFamily: type.ui[400], fontSize: type.size.xs,
    lineHeight: type.lineHeight(type.size.xs), color: color.ink2 };
  return (
    <View style={{ gap: 4, paddingHorizontal: 16, paddingVertical: 12 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <AppText
          style={{ flexShrink: 1, fontFamily: type.ui[600], fontSize: type.size.body,
            color: color.ink }}>
          {payment.student.name}
        </AppText>
        <AppText style={{ fontFamily: type.ui[700], fontSize: type.size.body, color: color.ink, fontVariant: ['tabular-nums'] }}>
          {`${refund ? `${t.enums.paymentKind.refund} ` : ''}${money(payment.amount, payment.currency)}`}
        </AppText>
      </View>
      <Ltr style={{ ...small, alignSelf: 'flex-start' }}>{payment.student.code}</Ltr>
      <AppText style={small}>{line}</AppText>
      {payment.note ? <AppText style={small}>{payment.note}</AppText> : null}
      {invoiceOnly ? <ReceiptViewer payment={payment} /> : null}
      {files ? <AttachmentsViewer path={`/payments/${payment.id}/attachments`} name={payment.student.name} /> : null}
      {!files && !invoiceOnly ? (
        <AppText style={{ ...small, color: color.ink3 }}>{t.mobileMoney.noReceipt}</AppText>
      ) : null}
      <AdminAmountEdit payment={payment} />
    </View>
  );
}
