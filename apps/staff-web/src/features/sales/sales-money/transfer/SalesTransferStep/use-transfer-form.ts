import { type MoneySend, onTheWay } from '@ab/client-core/money-save';
import type { SalesMoneySubscriptionView } from '@ab/shared';
import { type QueryClient, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import type { ReceiptChoice } from '@/features/sales/sales-money/transfer/receipt';
import type {
  TransferForm,
  TransferInput,
} from '@/features/sales/sales-money/transfer/transfer.types';
import { transferTarget } from '@/features/sales/sales-money/transfer/use-sales-payment';

type Package = SalesMoneySubscriptionView;

interface Entered {
  /** No amount while none is typed: the one offered follows what is still due. */
  form: Omit<TransferForm, 'amount'> & { amount: string | null };
  attachments: ReceiptChoice[];
  /** Taken from a transfer on its way: its files are about that package alone. */
  found?: boolean;
}

/** What is entered for a package: nothing yet, or the transfer that waits for its answer. */
function enteredFor(client: QueryClient, id: string, blank: Entered): Entered {
  const sent = client
    .getMutationCache()
    .find<unknown, Error, MoneySend<TransferInput>>(onTheWay(transferTarget(id)))?.state
    .variables?.input;
  return sent ? { form: sent.form, attachments: sent.attachments, found: true } : blank;
}

const dueText = (sub: Package | undefined): string => (sub ? String(sub.due || sub.price) : '');

/** The transfer being filled in, for the package that was picked when the form opened first. */
export function useTransferForm(first: Package | undefined, today: string) {
  const client = useQueryClient();
  const blank = { amount: null, day: today, note: '' };
  const [{ form, attachments }, setEntered] = useState<Entered>(() =>
    enteredFor(client, first?.id ?? '', { form: blank, attachments: [] }),
  );
  return {
    attachments,
    /** As it shows for the package as it stands now. */
    formOf: (sub: Package | undefined): TransferForm => ({
      ...form,
      amount: form.amount ?? dueText(sub),
    }),
    setForm: (patch: Partial<TransferForm>) =>
      setEntered((held) => ({ ...held, form: { ...held.form, ...patch } })),
    setAttachments: (chosen: ReceiptChoice[]) =>
      setEntered((held) => ({ ...held, attachments: chosen })),
    startFor: (id: string) =>
      setEntered(({ found, attachments: held }) =>
        enteredFor(client, id, { form: blank, attachments: found ? [] : held }),
      ),
  };
}
