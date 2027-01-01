import { mappedRouteForm } from '@ab/client-core';
import { earningIdsOf, parseAmount, teacherPaymentCreateSchema } from '@ab/money';
import { teacherEarningRoutes } from '@ab/shared';
import { useSelector } from '@tanstack/react-form';
import { useId, useImperativeHandle, useRef } from 'react';
import { useAppForm, useUploadMaxBytes } from '@ab/web-kit';
import { paidAtDay, paidAtFor } from '@/features/finance/payments';
import { dateLabel } from '@/features/teaching/schedule';
import { payErrorText } from './pay-error-text';
import { payIssues } from './pay-issues';
import { earlierText, messagesFor, summaryOf } from './pay-texts';
import type { PayDialogProps, PayValues } from './PayDialog.types';
import { usePaySave } from './use-pay-save';

const noop = () => undefined;

/** The id that makes a retry the same payment comes with the save, not with the form. */
const route = {
  ...teacherEarningRoutes.record,
  body: teacherPaymentCreateSchema.omit({ clientRequestId: true }),
};

const startValues = (ceiling: number): PayValues => ({
  amount: String(ceiling),
  method: 'bank',
  day: paidAtDay(),
  note: '',
  file: null,
});

function bodyOf(values: PayValues) {
  const amount = parseAmount(values.amount);
  const paidAt = paidAtFor(values.day);
  const note = values.note.trim() || null;
  return amount === null ? null : { amount, method: values.method, paidAt, note };
}

/**
 * The amount defaults to what the ticked sessions owe, or to a payment of them that waits for its
 * answer; a refused pay keeps its own line.
 */
export function usePayDialog(props: PayDialogProps) {
  const { selected, onClose } = props;
  const amount = useRef<{ clear: () => void }>(null);
  const save = usePaySave(props, () => amount.current?.clear());
  const { ceiling, saving } = save;
  const maxBytes = useUploadMaxBytes();
  const form = useAppForm(
    mappedRouteForm({
      route,
      defaultValues: save.sent ?? startValues(ceiling),
      check: (values: PayValues) => payIssues(values, { ceiling, maxBytes }),
      send: (body) => {
        save.send({ body, values: form.state.values, earningIds: earningIdsOf(selected) });
        return Promise.resolve();
      },
      toBody: bodyOf,
    }),
  );
  // The next payment is typed on purpose: a second press of this amount would pay too much.
  useImperativeHandle(amount, () => ({ clear: () => form.setFieldValue('amount', '') }), [form]);
  const day = useSelector(form.store, (s) => s.values.day);
  return {
    form,
    formId: useId(),
    messages: messagesFor(ceiling),
    today: paidAtDay(),
    dayHint: dateLabel(day),
    blocked: ceiling <= 0 || save.blocked,
    summary: summaryOf(selected.size, save.owed),
    busy: saving,
    // Left under way, it could not say what the answer was.
    close: saving ? noop : onClose,
    earlier: save.earlier && earlierText(save.earlier, save.rest),
    refusal: save.error && payErrorText(save.error),
  };
}
