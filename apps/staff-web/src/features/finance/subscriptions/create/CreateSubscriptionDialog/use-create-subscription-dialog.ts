import { useId, useState, type SubmitEvent } from 'react';
import { useCustomPrice } from '@/features/finance/subscriptions/custom-price/use-custom-price';
import {
  INITIAL_PRICING,
  pricingLessons,
  type PricingForm,
} from '@/features/finance/subscriptions/create/pricing-form';
import type { PickedStudent } from '@/features/finance/subscriptions/create/StudentPicker';
import { useFormRequestId } from '@/features/finance/subscriptions/create/use-form-request-id';
import { useStartDay } from '@/features/finance/subscriptions/create/use-start-day';
import {
  usePricingBody,
  useSubscriptionQuote,
} from '@/features/finance/subscriptions/create/use-subscription-quote';
import type { CreateSubscriptionDialogProps } from './CreateSubscriptionDialog.types';
import { useCancelAsk } from './use-cancel-ask';
import { useCreateSave } from './use-create-save';

export function useCreateSubscriptionDialog(props: CreateSubscriptionDialogProps) {
  const formId = useId();
  const [student, setStudent] = useState<PickedStudent | null>(props.student ?? null);
  const [form, setForm] = useState<PricingForm>(props.initial ?? INITIAL_PRICING);
  const [notes, setNotes] = useState('');
  const pricing = usePricingBody(form);
  const quote = useSubscriptionQuote(student?.id ?? '', pricing);
  const price = useCustomPrice({ quote: quote.data, active: student !== null });
  const start = useStartDay(pricingLessons(pricing));
  const clientRequestId = useFormRequestId();
  const save = useCreateSave(props.onSaved);
  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    const custom = price.check();
    const { startsOn, extra } = start;
    if (!student || !startsOn || !custom) return;
    const notesBody = { notes: notes.trim() || null };
    const body = { studentId: student.id, pricing, startsOn, ...notesBody, ...extra, ...custom };
    save.mutate({ ...body, clientRequestId });
  };
  const patchForm = (patch: Partial<PricingForm>) => setForm((f) => ({ ...f, ...patch }));
  const cancel = useCancelAsk(() => save.reset());
  return {
    formId,
    student,
    studentName: student?.name,
    setStudent,
    form,
    patchForm,
    notes,
    setNotes,
    pricing,
    price,
    start,
    save,
    submit,
    cancel,
  };
}
