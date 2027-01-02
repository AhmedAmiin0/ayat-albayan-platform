import { useState } from 'react';
import type { SalesPaymentView } from '@ab/shared';
import { money, t, useNow } from '@ab/mobile-kit';
import { type ReadState, waitsFor } from '@/payments';
import { useSalesPayment } from '@/sales-subscribe/hooks/use-sales-payment';
import { transferProblem } from '@/sales-subscribe/lib/sales-errors';
import { checkTransfer, draftFor, type TransferDraft } from '@/sales-subscribe/lib/transfer-form';
import type { TransferFormProps } from './TransferForm.types';

/** Why the list is old, once it could not be read. */
const unreadText = (read: ReadState): string =>
  read === 'offline' ? t.mobileFinance.offline : t.common.loadFailed;

const labelOf = ({ saving, reading }: { saving: boolean; reading: boolean }): string => {
  if (saving) return t.salesMoney.saving;
  return reading ? t.common.loading : t.salesMoney.saveTransfer;
};

type Sending = Pick<ReturnType<typeof useSalesPayment>, 'error' | 'saving'>;

/** What the save came to, or else why the list the transfer is entered on is not current. */
const problemOf = (pay: Sending, { gone, read, entry }: TransferFormProps, unread: boolean) =>
  transferProblem({ error: entry?.draft ? pay.error : null, saving: pay.saving, gone }) ??
  (unread ? unreadText(read) : undefined);

/** Booked from another screen meanwhile; a transfer that went out from here has its own line. */
const earlierText = (booked: SalesPaymentView | undefined, known: boolean): string | undefined =>
  booked && !known
    ? t.payments.bookedBefore.replace('{amount}', money(booked.amount, booked.currency))
    : undefined;

export function useTransferForm(props: TransferFormProps) {
  const { sub, phone, screen, bind, entry, meanwhile, gone, read, clientRequestId, onChange } =
    props;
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
      pay.send({ ...check.input, entry: { sub, draft, clientRequestId }, phone, screen });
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
    earlier: earlierText(meanwhile, pay.known),
    problem: problemOf(pay, props, unread),
    label: labelOf({ saving: pay.saving, reading }),
    saving: pay.saving,
    busy: pay.saving || reading,
    unread,
    submit,
  };
}
