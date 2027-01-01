import type { PaymentMethod } from '@ab/catalog';
import type { PaymentRow } from '@/modules/finance/payments/payments.repo';

/** What a send says of its payment beside the files. */
export interface SentEntry {
  amount: number;
  currency: string;
  method: PaymentMethod;
  /** ISO instant; its day in Riyadh is what was picked. */
  paidAt: string;
}

export type BookedEntry = Pick<
  PaymentRow,
  'amount' | 'currency' | 'method' | 'original_amount' | 'original_currency' | 'paid_at'
>;
