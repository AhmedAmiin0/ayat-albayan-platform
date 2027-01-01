import { useServerNow } from '@ab/client-core';
import { parseAmount } from '@ab/money';
import type { SalesMoneySubscriptionView, SalesPaymentView } from '@ab/shared';
import { t, useUploadMaxBytes } from '@ab/web-kit';
import { type SubmitEvent, useId, useState } from 'react';
import { moneyText, todayIn } from '@/features/finance/subscriptions';
import type { Bind } from '@/features/sales/sales-money/api';
import { transferErrorText } from '@/features/sales/sales-money/errors';
import { heldClose } from '@/features/sales/sales-money/held-close';
import { offeredWith } from '@/features/sales/sales-money/transfer/package-now';
import { attachmentsFor } from '@/features/sales/sales-money/transfer/receipt';
import { useSalesPayment } from '@/features/sales/sales-money/transfer/use-sales-payment';
import type { SalesTransferStepProps } from './SalesTransferStep.types';
import { useFamilyRead } from './use-family-read';
import { useTransferForm } from './use-transfer-form';

type Package = SalesMoneySubscriptionView;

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

interface Outcome {
  earlier: SalesPaymentView | undefined;
  error: Error | null;
}

/** What the last transfer came to, when it is not the one entered. */
const problemOf = ({ earlier, error }: Outcome): string | null =>
  earlier ? bookedText(earlier) : error && transferErrorText(error);

/** A smaller amount leaves the package unpaid but still saves (R-ASST-04). */
export function useSalesTransferStep(props: SalesTransferStepProps) {
  const { fixed, packages, chat, onClose, onSaved } = props;
  const formId = useId();
  const maxBytes = useUploadMaxBytes();
  const [picked, setPicked] = useState(() => fixed ?? onlyOne(packages));
  // Riyadh's day when the dialog opened, held (as SalesSubscribeStep): the default day and the
  // date field's max. A dialog left open past midnight keeps it until it is opened again.
  const today = todayIn('Asia/Riyadh', useServerNow());
  const entry = useTransferForm(picked, today);
  const [amountError, setAmountError] = useState<string | null>(null);
  const bind = bindFor(props, picked);
  const listed = listedNow(props, picked);
  const save = useSalesPayment({ subscriptionId: picked?.id ?? '', listed, bind, onSaved });
  const { sub, saving, blocked } = save;
  const family = useFamilyRead(chat, save.known);
  const form = entry.formOf(sub);
  const attachments = attachmentsFor(entry.attachments, sub?.id ?? '');

  const pick = (id: string) => {
    setPicked(packages.find((pkg) => pkg.id === id));
    entry.startFor(id);
  };
  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    const amount = parseAmount(form.amount) ?? 0;
    setAmountError(amount > 0 ? null : t.salesMoney.error.amount);
    if (!sub || amount <= 0 || family.waits) return;
    // Offered or typed, it is what this press sends: a retry sends it again.
    entry.setForm(form);
    save.send({ sub, amount, form, attachments });
  };
  return {
    ...{ formId, sub, saving, blocked },
    family,
    offered: offeredWith(packages, sub),
    close: heldClose(saving, onClose),
    pick,
    submit,
    problems: [problemOf(save), family.problem].filter((text) => text !== null),
    entry: {
      form,
      setForm: entry.setForm,
      today,
      amountError,
      saving,
      attachments,
      setAttachments: entry.setAttachments,
      maxBytes,
      bind,
    },
  };
}
