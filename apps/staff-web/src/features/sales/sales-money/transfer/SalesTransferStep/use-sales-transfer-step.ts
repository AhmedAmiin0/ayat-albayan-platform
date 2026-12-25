import { useServerNow } from '@ab/client-core';
import { parseAmount } from '@ab/money';
import type { SalesMoneySubscriptionView, SalesPaymentView } from '@ab/shared';
import { t, useUploadMaxBytes } from '@ab/web-kit';
import { type SubmitEvent, useId, useState } from 'react';
import { moneyText, todayIn } from '@/features/finance/subscriptions';
import type { Bind } from '@/features/sales/sales-money/api';
import { transferErrorText } from '@/features/sales/sales-money/errors';
import { heldClose } from '@/features/sales/sales-money/followed-save';
import { offeredWith } from '@/features/sales/sales-money/transfer/package-now';
import { attachmentsFor, type ReceiptChoice } from '@/features/sales/sales-money/transfer/receipt';
import type { TransferForm } from '@/features/sales/sales-money/transfer/transfer.types';
import { useSalesPayment } from '@/features/sales/sales-money/transfer/use-sales-payment';
import type { SalesTransferStepProps } from './SalesTransferStep.types';

type Package = SalesMoneySubscriptionView;

const formFor = (sub: Package | undefined, day: string): TransferForm => ({
  amount: sub ? String(sub.due || sub.price) : '',
  day,
  note: '',
});

const onlyOne = (packages: readonly Package[]): Package | undefined =>
  packages.length === 1 ? packages[0] : undefined;

/** The package picked as the family lists it now: a new one may not be on the list yet. */
const listedNow = (
  { packages, fixed }: Pick<SalesTransferStepProps, 'packages' | 'fixed'>,
  picked: Package | undefined,
): Package | undefined => packages.find(({ id }) => id === picked?.id) ?? fixed ?? undefined;

const bindFor = ({ bindOf }: SalesTransferStepProps, picked: Package | undefined): Bind =>
  picked && bindOf ? bindOf(picked.student.id) : {};

const bookedText = ({ amount, currency }: SalesPaymentView): string =>
  t.payments.bookedEarlier.replace('{amount}', moneyText(amount, currency));

/** What the last transfer came to, when it is not the one entered. */
const problemOf = ({ earlier, error }: { earlier: SalesPaymentView | null; error: Error | null }) =>
  earlier ? bookedText(earlier) : error && transferErrorText(error);

/** A smaller amount leaves the package unpaid but still saves (R-ASST-04). */
export function useSalesTransferStep(props: SalesTransferStepProps) {
  const { fixed, packages, onClose, onSaved } = props;
  const formId = useId();
  const maxBytes = useUploadMaxBytes();
  const [picked, setPicked] = useState(() => fixed ?? onlyOne(packages));
  // Riyadh's day when the dialog opened, held (as SalesSubscribeStep): the default day and the
  // date field's max. A dialog left open past midnight keeps it until it is opened again.
  const today = todayIn('Asia/Riyadh', useServerNow());
  const [form, setForm] = useState(() => formFor(picked, today));
  const [chosen, setChosen] = useState<ReceiptChoice[]>([]);
  const [amountError, setAmountError] = useState<string | null>(null);
  const bind = bindFor(props, picked);
  const listed = listedNow(props, picked);
  const save = useSalesPayment({ subscriptionId: picked?.id ?? '', listed, bind, onSaved });
  const { sub, saving } = save;
  const attachments = attachmentsFor(chosen, sub?.id ?? '');

  const pick = (id: string) => {
    const next = packages.find((pkg) => pkg.id === id);
    setPicked(next);
    setForm(formFor(next, today));
  };
  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    const amount = parseAmount(form.amount) ?? 0;
    setAmountError(amount > 0 ? null : t.salesMoney.error.amount);
    if (sub && amount > 0) save.send({ sub, amount, form, attachments });
  };
  return {
    formId,
    sub,
    saving,
    offered: offeredWith(packages, sub),
    close: heldClose(saving, onClose),
    pick,
    submit,
    problem: problemOf(save),
    entry: {
      form,
      setForm: (patch: Partial<TransferForm>) => setForm((f) => ({ ...f, ...patch })),
      today,
      amountError,
      attachments,
      setAttachments: setChosen,
      maxBytes,
      bind,
    },
  };
}
