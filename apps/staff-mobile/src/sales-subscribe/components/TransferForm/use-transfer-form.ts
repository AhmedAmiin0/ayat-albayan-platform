import { useState } from 'react';
import { t, useNow } from '@ab/mobile-kit';
import { type ReadState, waitsFor } from '@/payments';
import { useSalesPayment } from '@/sales-subscribe/hooks/use-sales-payment';
import { transferProblem } from '@/sales-subscribe/lib/sales-errors';
import { checkTransfer, draftFor, type TransferDraft } from '@/sales-subscribe/lib/transfer-form';
import type { TransferFormProps } from './TransferForm.types';

const UNREAD: Partial<Record<ReadState, string>> = {
  failed: t.common.loadFailed,
  offline: t.mobileFinance.offline,
};

const labelOf = ({ saving, reading }: { saving: boolean; reading: boolean }): string => {
  if (saving) return t.salesMoney.saving;
  return reading ? t.common.loading : t.salesMoney.saveTransfer;
};

type Sending = Pick<ReturnType<typeof useSalesPayment>, 'error' | 'saving'>;

/** What the save came to, or else why the list the transfer is entered on is not current. */
const problemOf = (pay: Sending, { gone, read }: TransferFormProps, unread: boolean) =>
  transferProblem({ error: pay.error, saving: pay.saving, gone }) ??
  (unread ? UNREAD[read] : undefined);

export function useTransferForm(props: TransferFormProps) {
  const { sub, phone, bind, entry, gone, read, clientRequestId, onChange } = props;
  const now = useNow();
  const pay = useSalesPayment(props);
  const { unread, reading } = waitsFor(read, pay.known);
  const [tried, setTried] = useState(false);
  const draft = entry?.draft ?? draftFor(sub);
  const check = checkTransfer(draft, { sub, now });
  const submit = () => {
    onChange((d) => d);
    setTried(true);
    if (check.input) {
      pay.send({ ...check.input, entry: { sub, draft, clientRequestId }, phone });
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
    problem: problemOf(pay, props, unread),
    label: labelOf({ saving: pay.saving, reading }),
    busy: pay.saving || reading,
    unread,
    submit,
  };
}
