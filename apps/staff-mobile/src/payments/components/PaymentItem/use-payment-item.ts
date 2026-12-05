import type { PaymentView } from '@ab/money';
import { t, type, useTheme } from '@ab/mobile-kit';
import { useViewerTz } from '@/core/lib/clock';
import { instantDay } from '@/core/lib/money/format';
import { hasAttachments } from '@/core/ui/payment-files/receipt-file';

/** A booking invoice standing in for a receipt has its own viewer. */
const isInvoiceOnly = (p: PaymentView): boolean => p.invoice_id !== null && p.receipt_path === null;

const recordedBy = (p: PaymentView) =>
  p.recorded_by ? t.payments.recordedBy.replace('{name}', p.recorded_by.full_name) : null;

export function usePaymentItem(payment: PaymentView) {
  const tz = useViewerTz();
  const { color } = useTheme();
  const line = [
    t.enums.paymentMethod[payment.method],
    instantDay(payment.paid_at, tz),
    recordedBy(payment),
  ]
    .filter(Boolean)
    .join(' · ');
  const small = {
    fontFamily: type.ui[400],
    fontSize: type.size.xs,
    lineHeight: type.lineHeight(type.size.xs),
    color: color.ink2,
  };
  const headStyle = {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    gap: 8,
  };
  const nameStyle = {
    flexShrink: 1,
    fontFamily: type.ui[600],
    fontSize: type.size.body,
    color: color.ink,
  };
  const amountStyle = {
    fontFamily: type.ui[700],
    fontSize: type.size.body,
    color: color.ink,
    fontVariant: ['tabular-nums' as const],
  };
  return {
    headStyle,
    nameStyle,
    amountStyle,
    refund: payment.kind === 'refund',
    invoiceOnly: isInvoiceOnly(payment),
    files: hasAttachments(payment),
    line,
    small,
  };
}
