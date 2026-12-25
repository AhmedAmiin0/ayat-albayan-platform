import type { StudentLabel } from '@ab/shared';
import { useId, useState, type SubmitEvent } from 'react';
import { useCustomPrice } from '@/features/finance/subscriptions/custom-price/use-custom-price';
import { expectedPricePart } from '@/features/finance/subscriptions/create/price-changed';
import {
  INITIAL_PRICING,
  pricingLessons,
  type PricingForm,
} from '@/features/finance/subscriptions/create/pricing-form';
import { useFormRequestId } from '@/features/finance/subscriptions/create/use-form-request-id';
import { useSaveSubscription } from '@/features/finance/subscriptions/create/use-save-subscription';
import { useStartDay } from '@/features/finance/subscriptions/create/use-start-day';
import {
  usePricingBody,
  useSubscriptionQuote,
} from '@/features/finance/subscriptions/create/use-subscription-quote';
import { cancelControls, dialogView } from './create-subscription-dialog.helpers';
import type { CreateSubscriptionDialogProps } from './CreateSubscriptionDialog.types';

/**
 * One request id per open form; the price sent is the one shown (expectedPrice). A refused price
 * belongs to the package it quoted, so a pricing change drops it before it can be confirmed.
 */
export function useCreateSubscriptionDialog(props: CreateSubscriptionDialogProps) {
  const [student, setStudent] = useState<StudentLabel | null>(() => props.student ?? null);
  const [form, setForm] = useState<PricingForm>(() => props.initial ?? INITIAL_PRICING);
  const [notes, setNotes] = useState('');
  const [cancelId, setCancelId] = useState<string | null>(null);
  const pricing = usePricingBody(form);
  const { save, changed, failure } = useSaveSubscription(props.onSaved);
  const view = dialogView({ student, saving: save.isPending, open: pricing === null });
  const quote = useSubscriptionQuote(view.studentId, pricing);
  const price = useCustomPrice({ quote: quote.data, active: student !== null });
  const day = useStartDay(pricingLessons(form));
  const clientRequestId = useFormRequestId();
  const send = (shown: number | undefined) => {
    const custom = price.check();
    if (!student || !pricing || !day.startsOn || !custom) return;
    const body = { studentId: student.id, pricing, startsOn: day.startsOn, ...day.extra };
    const extra = { ...custom, ...expectedPricePart(custom, shown), clientRequestId };
    save.mutate({ ...body, notes: notes.trim() || null, ...extra });
  };
  return {
    ...view,
    formId: useId(),
    student,
    setStudent,
    fixedStudent: props.student !== undefined,
    saving: save.isPending,
    pricing,
    setPricing: (patch: Partial<PricingForm>) => {
      save.reset();
      setForm((f) => ({ ...f, ...patch }));
    },
    form,
    notes,
    setNotes,
    price,
    day,
    save,
    changed,
    failure,
    cancelId,
    setCancelId,
    ...cancelControls(setCancelId, save.reset),
    submit: (e: SubmitEvent) => {
      e.preventDefault();
      send(quote.data?.afterDiscount);
    },
    confirmNewPrice: () => send(changed?.afterDiscount),
  };
}
