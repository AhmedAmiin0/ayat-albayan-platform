import type { PaymentKind } from '@ab/catalog';
import { type MoneySend, onTheWay } from '@ab/client-core/money-save';
import { type QueryClient, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import type { SubscriptionView } from '@/features/finance/subscriptions';
import type { PaymentForm } from './PaymentFields';
import { paidAtDay } from './pay-day';
import { paymentTarget } from './payment-target';
import { defaultAmount } from './payment-texts';
import type { PaymentInput } from './RecordPaymentDialog.types';

interface Entry extends Pick<PaymentInput, 'form' | 'currency' | 'file' | 'attachments'> {
  /** Taken from a payment on its way: it is about that package alone. */
  found?: boolean;
}

const newEntry = (): Entry => ({
  form: { amount: '', method: 'bank', day: paidAtDay(), note: '' },
  currency: '',
  file: null,
  attachments: [],
});

const patched = (held: Entry, patch: Partial<PaymentForm>): Entry => ({
  ...held,
  form: { ...held.form, ...patch },
  attachments: patch.method && patch.method !== 'bank' ? [] : held.attachments,
});

interface Payable {
  sub: SubscriptionView;
  kind: PaymentKind;
}

/** The entry for a package: what it still owes, or its payment that waits for an answer. */
function entryFor(client: QueryClient, held: Entry, { sub, kind }: Payable): Entry {
  const sent = client
    .getMutationCache()
    .find<unknown, Error, MoneySend<PaymentInput>>(onTheWay(paymentTarget(kind, sub)))?.state
    .variables?.input;
  if (sent) {
    const { form, currency, file, attachments } = sent;
    return { form, currency, file, attachments, found: true };
  }
  const start = held.found ? newEntry() : held;
  return { ...patched(start, { amount: defaultAmount(sub, kind) }), currency: sub.currency };
}

/** What the admin fills in. */
export function usePaymentEntry(first: SubscriptionView | undefined, kind: PaymentKind) {
  const client = useQueryClient();
  const [values, setValues] = useState<Entry>(() =>
    first ? entryFor(client, newEntry(), { sub: first, kind }) : newEntry(),
  );
  const set = (patch: Partial<Entry>) => setValues((held) => ({ ...held, ...patch }));
  return {
    values,
    setFields: (patch: Partial<PaymentForm>) => setValues((held) => patched(held, patch)),
    setCurrency: (currency: string) => set({ currency }),
    setFile: (file: File | null) => set({ file }),
    setAttachments: (attachments: File[]) => set({ attachments }),
    startWith: (sub: SubscriptionView) =>
      setValues((held) => entryFor(client, held, { sub, kind })),
  };
}
