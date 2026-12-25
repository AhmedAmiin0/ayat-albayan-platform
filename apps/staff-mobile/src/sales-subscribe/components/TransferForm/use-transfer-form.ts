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
  const [ownId] = useState(requestId);
  const clientRequestId = entry?.clientRequestId ?? ownId;
  const pay = useSalesPayment({ ...props, clientRequestId });
  const [tried, setTried] = useState(false);
  const draft = entry?.draft ?? draftFor(sub);
  const check = checkTransfer(draft, { sub, now });
  const submit = () => {
    onChange(ownId, (d) => d);
    setTried(true);
    if (check.input) pay.mutate({ ...check.input, clientRequestId });
  };
  return {
    now,
    draft,
    errors: tried ? check.errors : {},
    set: (patch: Partial<TransferDraft>) => onChange(ownId, (d) => ({ ...d, ...patch })),
    setAttachments: (next: (list: TransferDraft['attachments']) => TransferDraft['attachments']) =>
      onChange(ownId, (d) => ({ ...d, attachments: next(d.attachments) })),
    problem: transferProblem({ error: pay.error, saving: pay.saving, gone }),
    saving: pay.saving,
    submit,
  };
}
