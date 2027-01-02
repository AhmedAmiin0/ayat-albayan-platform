import type { SalesMoneySubscriptionView } from '@ab/shared';
import type { Bind } from '@/features/sales/sales-money/api';
import type { SalesTransferStepProps } from '@/features/sales/sales-money/transfer/SalesTransferStep/SalesTransferStep.types';
import type { ReceiptChoice } from '@/features/sales/sales-money/transfer/receipt';
import type { TransferForm } from '@/features/sales/sales-money/transfer/transfer.types';

export interface TransferEntryProps extends Pick<
  SalesTransferStepProps,
  'chat' | 'onBookCourse' | 'onClose'
> {
  sub: SalesMoneySubscriptionView;
  form: TransferForm;
  setForm: (patch: Partial<TransferForm>) => void;
  /** The day the dialog opened on: no transfer is later. */
  today: string;
  amountError: string | null;
  dayError: string | null;
  saving: boolean;
  attachments: ReceiptChoice[];
  setAttachments: (list: ReceiptChoice[]) => void;
  maxBytes: number;
  bind: Bind;
}
