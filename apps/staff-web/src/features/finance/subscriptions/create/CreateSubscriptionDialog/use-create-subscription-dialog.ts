import type { StudentLabel } from '@ab/shared';
import { useId, useState, type SubmitEvent } from 'react';
import { useCustomPrice } from '@/features/finance/subscriptions/custom-price/use-custom-price';
import { askedPackage } from '@/features/finance/subscriptions/create/asked-package';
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
  const quote = useSubscriptionQuote(studentId, pricing).data;
  const price = useCustomPrice({ quote, active: student !== null });
  const day = useStartDay(pricingLessons(form));
  const askedAt = (shown: number | undefined) =>
    askedPackage({ pricing, start: day.body, custom: price.body, shown });
  const entered = askedAt(quote?.afterDiscount);
  const save = useSaveSubscription({ studentId, entered, onSaved: props.onSaved });
  const { saving, earlier, changed, failure, error } = save;
  const send = (asked: typeof entered) => {
    price.check();
    if (!student || !asked) return;
    save.send({ studentId, ...asked, notes: notes.trim() || null });
  };
  return {
    ...dialogView({ student, saving, blocked: save.blocked, pricing }),
    ...{ formId: useId(), student, setStudent, saving, form, notes, setNotes },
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
      send(entered);
    },
    confirmNewPrice: () => send(askedAt(changed?.afterDiscount)),
  };
}
