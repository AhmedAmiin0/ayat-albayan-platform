import type { Receipt } from '@/core/lib/receipts/receipt';
import { useStableHandler } from '@/core/lib/stable-handler';
import { type PaymentDraft, withFile } from '@/payments/lib/payment-form';
import { withoutAttachment } from '@/payments/receipts/attachments';

interface FilesOptions {
  /** The package on the form. */
  subscriptionId: string;
  edit: (next: (draft: PaymentDraft) => PaymentDraft) => void;
}

export function usePaymentFiles({ subscriptionId, edit }: FilesOptions) {
  const addTo = useStableHandler((pickedOn: string, receipt: Receipt) => {
    if (pickedOn === subscriptionId) edit((draft) => withFile(draft, receipt));
  });
  return {
    /**
     * A file may be read late: it is of the package on which it was picked, or of none. Also
     * during a save, which may be refused, or be that of an earlier form.
     */
    addFile: (receipt: Receipt) => addTo(subscriptionId, receipt),
    removeFile: (index: number) =>
      edit((draft) => ({
        ...draft,
        attachments: withoutAttachment(draft.attachments, index),
      })),
  };
}
