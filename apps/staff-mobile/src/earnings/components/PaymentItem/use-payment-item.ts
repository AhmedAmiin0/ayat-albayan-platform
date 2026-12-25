import { t } from '@ab/mobile-kit';
import { useViewerTz } from '@/core/lib/clock';
import { egp } from '@/earnings/lib/format';
import { detailText, voidedText } from './payment-item.helpers';
import type { PaymentItemProps } from './PaymentItem.types';

export function usePaymentItem({ payment }: PaymentItemProps) {
  const tz = useViewerTz();
  const amount = egp(payment.amount);
  const voided = voidedText(payment);
  return {
    amount,
    heard: [amount, voided?.heard].filter(Boolean).join(t.common.listSeparator),
    voided: voided?.read,
    detail: detailText(payment, tz),
  };
}
