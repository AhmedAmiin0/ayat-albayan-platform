import type { PaymentLinkView } from '@ab/shared';

export interface AmountCellProps {
  link: Pick<PaymentLinkView, 'amount' | 'currency' | 'original'>;
}
