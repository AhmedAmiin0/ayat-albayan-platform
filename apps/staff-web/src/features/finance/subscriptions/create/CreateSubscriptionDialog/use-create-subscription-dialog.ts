import type { StudentLabel } from '@ab/shared';
import { useId, useState, type SubmitEvent } from 'react';
import { useCustomPrice } from '@/features/finance/subscriptions/custom-price/use-custom-price';
import { expectedPricePart } from '@/features/finance/subscriptions/create/price-changed';
import {
  INITIAL_PRICING,
  pricingLessons,
  type PricingForm,
} from '@/features/finance/subscriptions/create/pricing-form';
import { useSaveSubscription } from '@/features/finance/subscriptions/create/use-save-subscription';
import { useStartDay } from '@/features/finance/subscriptions/create/use-start-day';
import {
  usePricingBody,
  useSubscriptionQuote,
} from '@/features/finance/subscriptions/create/use-subscription-quote';
import { cancelControls, dialogView } from './create-subscription-dialog.helpers';
import type { CreateSubscriptionDialogProps } from './CreateSubscriptionDialog.types';

const noop = () => undefined;

/**
 * The price sent is the one shown (expectedPrice). A refused price belongs to the package it
 * quoted, so a pricing change drops it before it can be confirmed.
 */
export function useCreateSubscriptionDialog(props: CreateSubscriptionDialogProps) {
  const [student, setStudent] = useState<StudentLabel | null>(() => props.student ?? null);
  const [form, setForm] = useState<PricingForm>(() => props.initial ?? INITIAL_PRICING);
  const [notes, setNotes] = useState('');
  const [cancelId, setCancelId] = useState<string | null>(null);
  const pricing = usePricingBody(form);
  const studentId = student?.id ?? '';
  const save = useSaveSubscription({ studentId, pricing, onSaved: props.onSaved });
  const { saving, earlier, changed, failure, error } = save;
  const quote = useSubscriptionQuote(studentId, pricing);
  const price = useCustomPrice({ quote: quote.data, active: student !== null });
  const day = useStartDay(pricingLessons(form));
  const send = (shown: number | undefined) => {
    const custom = price.check();
    if (!student || !pricing || !day.startsOn || !custom) return;
    const body = { studentId, pricing, startsOn: day.startsOn, ...day.extra };
    const extra = { ...custom, ...expectedPricePart(custom, shown) };
    save.send({ ...body, notes: notes.trim() || null, ...extra });
  };
  return {
    ...dialogView({ student, saving, open: pricing === null }),
    ...{ formId: useId(), student, setStudent, saving, pricing, form, notes, setNotes },
    ...{ price, day, earlier, changed, failure, error, cancelId, setCancelId },
    // Left under way, it could not say what the answer was, nor for which student.
    close: saving ? noop : props.onClose,
    fixedStudent: props.student !== undefined || saving,
    setPricing: (patch: Partial<PricingForm>) => {
      save.forgive();
      setForm((f) => ({ ...f, ...patch }));
    },
    ...cancelControls(setCancelId, save.forgive),
    submit: (e: SubmitEvent) => {
      e.preventDefault();
      send(quote.data?.afterDiscount);
    },
    confirmNewPrice: () => send(changed?.afterDiscount),
  };
}
