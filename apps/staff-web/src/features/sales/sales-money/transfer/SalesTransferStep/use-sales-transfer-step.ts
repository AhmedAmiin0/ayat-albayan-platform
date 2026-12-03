import { useServerNow } from '@ab/client-core';
import { useId, useState, type SubmitEvent } from 'react';
import { t, useUploadMaxBytes } from '@ab/web-kit';
import { todayIn } from '@/features/finance/subscriptions';
import { attachmentsFor, type ReceiptChoice } from '@/features/sales/sales-money/transfer/receipt';
import {
  useSalesPayment,
  type TransferForm,
} from '@/features/sales/sales-money/transfer/use-sales-payment';
import type { SalesTransferStepProps } from './SalesTransferStep.types';
import { amountOk, firstPick, formFor } from './transfer-form';

export function useSalesTransferStep({ fixed, packages, onSaved, bindOf }: SalesTransferStepProps) {
  const formId = useId();
  const maxBytes = useUploadMaxBytes();
  const [pickedId, setPickedId] = useState(() => firstPick(fixed, packages));
  const sub = fixed ?? packages.find((p) => p.id === pickedId);
  // Riyadh's day when the dialog opened, held (as SalesSubscribeStep): the default day and the
  // date field's max. A dialog left open past midnight keeps it until it is opened again.
  const today = todayIn('Asia/Riyadh', useServerNow());
  const [form, setForm] = useState<TransferForm>(() => formFor(sub, today));
  const [chosen, setChosen] = useState<ReceiptChoice[]>([]);
  const [amountError, setAmountError] = useState<string | null>(null);
  const bind = sub && bindOf ? bindOf(sub.student.id) : {};
  const save = useSalesPayment(onSaved, bind);
  const attachments = sub ? attachmentsFor(chosen, sub.id) : [];
  const pick = (id: string) => {
    setPickedId(id);
    setForm(
      formFor(
        packages.find((p) => p.id === id),
        today,
      ),
    );
  };
  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    if (!sub || save.isPending) return;
    const ok = amountOk(form.amount);
    setAmountError(ok ? null : t.salesMoney.error.amount);
    if (ok) save.mutate({ sub, form, attachments });
  };
  const patchForm = (patch: Partial<TransferForm>) => setForm((f) => ({ ...f, ...patch }));
  return {
    formId,
    maxBytes,
    pickedId,
    pick,
    sub,
    today,
    form,
    patchForm,
    setChosen,
    amountError,
    bind,
    save,
    attachments,
    submit,
  };
}
