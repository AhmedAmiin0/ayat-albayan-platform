import { earlierWords, useServerNow } from '@ab/client-core';
import { parseAmount } from '@ab/money';
import type { SalesMoneySubscriptionView, SalesPaymentView } from '@ab/shared';
import { t, useUploadMaxBytes } from '@ab/web-kit';
import { type SubmitEvent, useId, useState } from 'react';
import { dayProblem } from '@/features/finance/payments';
import { moneyText, todayIn } from '@/features/finance/subscriptions';
import type { Bind } from '@/features/sales/sales-money/api';
import { transferErrorText } from '@/features/sales/sales-money/errors';
import { heldClose } from '@/features/sales/sales-money/held-close';
import { offeredWith } from '@/features/sales/sales-money/transfer/package-now';
import { attachmentsFor } from '@/features/sales/sales-money/transfer/receipt';
import { useSalesPayment } from '@/features/sales/sales-money/transfer/use-sales-payment';
import type { SalesTransferStepProps } from './SalesTransferStep.types';
import type { TransferEntryProps } from './TransferEntry';
import { familyRead, useFamilyList } from './use-family-read';
import { useTransferForm } from './use-transfer-form';

type Package = SalesMoneySubscriptionView;

const onlyOne = (packages: readonly Package[]): Package | undefined =>
  packages.length === 1 ? packages[0] : undefined;

/**
 * The package picked as the family lists it now: a new one may not be on the list yet, or no more,
 * and then stands here as it was made, which is never `current`.
 */
function listedNow(
  { packages, fixed }: Pick<SalesTransferStepProps, 'packages' | 'fixed'>,
  { picked, current }: { picked: Package | undefined; current: boolean },
) {
  const listed = packages.find(({ id }) => id === picked?.id);
  return { listed: listed ?? fixed ?? undefined, current: current && listed !== undefined };
}

/** What the family's list of now says is owed: it lists only packages that owe. */
const leftOf = (packages: readonly Package[], sub: Package | undefined): number =>
  packages.find(({ id }) => id === sub?.id)?.due ?? 0;

const bindFor = ({ bindOf }: SalesTransferStepProps, picked: Package | undefined): Bind =>
  picked && bindOf ? bindOf(picked.student.id) : {};

interface Found {
  /** What the package owes, once its list was read after the payment. */
  left: number | undefined;
  same: boolean;
}

const bookedText = ({ amount, currency }: SalesPaymentView, { left, same }: Found): string =>
  earlierWords(t.payments, {
    amount: moneyText(amount, currency),
    rest: left === undefined ? undefined : moneyText(left, currency),
    same,
  });

interface Outcome {
  earlier: SalesPaymentView | undefined;
  mayBeThis: boolean;
  error: Error | null;
}

/** What the last transfer came to when it is not the one entered, and why the list is old. */
function problemsOf(
  { earlier, mayBeThis, error }: Outcome,
  family: Pick<ReturnType<typeof familyRead>, 'current' | 'problem'>,
  left: number,
): string[] {
  const found = { left: family.current ? left : undefined, same: mayBeThis };
  const booked = earlier && bookedText(earlier, found);
  const lines = [booked ?? (error && transferErrorText(error)), family.problem];
  return lines.filter((text) => typeof text === 'string');
}

type EntryErrors = Pick<TransferEntryProps, 'amountError' | 'dayError'>;

const errorsOf = (amount: number, day: string): EntryErrors => ({
  amountError: amount > 0 ? null : t.salesMoney.error.amount,
  dayError: dayProblem(day),
});

interface Paying {
  picked: Package | undefined;
  onEarlier: () => void;
}

/** The transfer's save, on the family's list as it was read last. */
function useTransferSave(props: SalesTransferStepProps, { picked, onEarlier }: Paying) {
  const bind = bindFor(props, picked);
  const list = useFamilyList(props.chat);
  const save = useSalesPayment({
    subscriptionId: picked?.id ?? '',
    ...listedNow(props, { picked, current: list.current }),
    bind,
    onSaved: props.onSaved,
    onEarlier,
  });
  return { ...save, bind, family: familyRead(list, save.known) };
}

/** A smaller amount leaves the package unpaid but still saves (R-ASST-04). */
export function useSalesTransferStep(props: SalesTransferStepProps) {
  const { fixed, packages, onClose } = props;
  const [picked, setPicked] = useState(() => fixed ?? onlyOne(packages));
  // Riyadh's day when the dialog opened, held (as SalesSubscribeStep): the default day and the
  // date field's max. A dialog left open past midnight keeps it until it is opened again.
  const today = todayIn('Asia/Riyadh', useServerNow());
  const entry = useTransferForm(picked, today);
  const [errors, setErrors] = useState<EntryErrors>({ amountError: null, dayError: null });
  const onEarlier = () => entry.setForm({ amount: '' });
  const save = useTransferSave(props, { picked, onEarlier });
  const { sub, saving, family, bind } = save;
  const form = entry.formOf(sub);
  const attachments = attachmentsFor(entry.attachments, sub?.id ?? '');

  const pick = (id: string) => {
    setPicked(packages.find((pkg) => pkg.id === id));
    entry.startFor(id);
  };
  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    const amount = parseAmount(form.amount) ?? 0;
    const found = errorsOf(amount, form.day);
    setErrors(found);
    if (!sub || family.waits || found.amountError || found.dayError) return;
    // Offered or typed, it is what this press sends: a retry sends it again.
    entry.setForm(form);
    save.send({ sub, amount, form, attachments });
  };
  return {
    ...{ formId: useId(), sub, saving, blocked: save.blocked },
    family,
    offered: offeredWith(packages, sub),
    close: heldClose(saving, onClose),
    pick,
    submit,
    problems: problemsOf(save, family, leftOf(packages, sub)),
    entry: {
      form,
      setForm: entry.setForm,
      today,
      ...errors,
      saving,
      attachments,
      setAttachments: entry.setAttachments,
      maxBytes: useUploadMaxBytes(),
      bind,
    },
  };
}
