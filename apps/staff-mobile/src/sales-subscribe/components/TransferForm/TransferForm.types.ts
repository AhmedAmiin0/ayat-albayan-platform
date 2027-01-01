import type { SalesMoneySubscriptionView, SalesPaymentView } from '@ab/shared';
import type { ReadState } from '@/payments';
import type {
  BookedAnswer,
  DraftChange,
  TransferEntry,
} from '@/sales-subscribe/lib/transfer-entries';

export interface TransferFormProps {
  sub: SalesMoneySubscriptionView;
  phone: string;
  /** Marks what is sent from the open screen. */
  screen: symbol;
  /** The chat's phone for a child not hers (chatBinding, sales.renew_any); none for hers. */
  bind: { phone?: string };
  /** The family's list no longer has the package: nothing more is saved for it. */
  gone: boolean;
  /** The last read of the family's list: a new transfer is sent only on a current one. */
  read: ReadState;
  onRetry: () => void;
  entry: TransferEntry | undefined;
  /** Booked for the package from another screen after the entry was begun. */
  meanwhile: SalesPaymentView | undefined;
  /** The id of the package's transfer, the same for every press until it is booked. */
  clientRequestId: string;
  /** Any entry, and the save. */
  onChange: (change: DraftChange) => void;
  onBooked: (subscriptionId: string, answer: BookedAnswer) => void;
}
