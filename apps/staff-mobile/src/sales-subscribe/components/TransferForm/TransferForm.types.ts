import type { SalesMoneySubscriptionView } from '@ab/shared';
import type {
  BookedAnswer,
  DraftChange,
  TransferEntry,
} from '@/sales-subscribe/lib/transfer-entries.types';

export interface TransferFormProps {
  sub: SalesMoneySubscriptionView;
  phone: string;
  /** The chat's phone for a child not hers (chatBinding, sales.renew_any); none for hers. */
  bind: { phone?: string };
  /** The family's list no longer has the package: nothing more is saved for it. */
  gone: boolean;
  entry: TransferEntry | undefined;
  /** Any entry, and the save; the id is the form's own, used while the package has none yet. */
  onChange: (clientRequestId: string, change: DraftChange) => void;
  onBooked: (subscriptionId: string, answer: Omit<BookedAnswer, 'nextId'>) => void;
}
