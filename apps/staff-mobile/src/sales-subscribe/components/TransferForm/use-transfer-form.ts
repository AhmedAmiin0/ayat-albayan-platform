import { useState } from 'react';
import { useNow } from '@ab/mobile-kit';
import { requestId } from '@/core/lib/http/request-id';
import { useSalesPayment } from '@/sales-subscribe/hooks/use-sales-payment';
import { transferProblem } from '@/sales-subscribe/lib/sales-errors';
import { checkTransfer, draftFor, type TransferDraft } from '@/sales-subscribe/lib/transfer-form';
import type { TransferFormProps } from './TransferForm.types';

export function useTransferForm(props: TransferFormProps) {
  const { sub, entry, gone, onChange } = props;
  const now = useNow();
  const pay = useSalesPayment(props);
  const [ownId] = useState(requestId);
  const [tried, setTried] = useState(false);
  const draft = entry?.draft ?? draftFor(sub);
  const check = checkTransfer(draft, { sub, now });
  const submit = () => {
    onChange(ownId, (d) => d);
    setTried(true);
    const clientRequestId = entry?.clientRequestId ?? ownId;
    if (check.input) pay.mutate({ ...check.input, clientRequestId });
  };
  return {
    now,
    draft,
    errors: tried ? check.errors : {},
    set: (patch: Partial<TransferDraft>) => onChange(ownId, (d) => ({ ...d, ...patch })),
    setAttachments: (next: (list: TransferDraft['attachments']) => TransferDraft['attachments']) =>
      onChange(ownId, (d) => ({ ...d, attachments: next(d.attachments) })),
    problem: transferProblem({ error: pay.error, saving: pay.isPending, gone }),
    saving: pay.isPending,
    submit,
  };
}
