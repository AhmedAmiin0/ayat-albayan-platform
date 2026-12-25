import { useState } from 'react';
import { useNow } from '@ab/mobile-kit';
import { useSalesPayment } from '@/sales-subscribe/hooks/use-sales-payment';
import { transferProblem } from '@/sales-subscribe/lib/sales-errors';
import { checkTransfer, draftFor, type TransferDraft } from '@/sales-subscribe/lib/transfer-form';
import type { TransferFormProps } from './TransferForm.types';

export function useTransferForm(props: TransferFormProps) {
  const { sub, bind, entry, gone, clientRequestId, onChange } = props;
  const now = useNow();
  const pay = useSalesPayment(props);
  const [tried, setTried] = useState(false);
  const draft = entry?.draft ?? draftFor(sub);
  const check = checkTransfer(draft, { sub, now });
  const submit = () => {
    onChange((d) => d);
    setTried(true);
    if (check.input) {
      pay.send({ ...check.input, entry: { sub, draft, clientRequestId } });
    }
  };
  return {
    sub,
    gone,
    receiptFor: { studentId: sub.student.id, subscriptionId: sub.id, bind },
    now,
    draft,
    errors: tried ? check.errors : {},
    set: (patch: Partial<TransferDraft>) => onChange((d) => ({ ...d, ...patch })),
    setAttachments: (next: (list: TransferDraft['attachments']) => TransferDraft['attachments']) =>
      onChange((d) => ({ ...d, attachments: next(d.attachments) })),
    problem: transferProblem({ error: pay.error, saving: pay.saving, gone }),
    saving: pay.saving,
    submit,
  };
}
