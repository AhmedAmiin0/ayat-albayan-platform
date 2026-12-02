import { chatBinding } from '@ab/shared';
import { useId } from 'react';
import { pricingLessons, usePricingBody, type PricingForm } from '@/features/finance/subscriptions';
import { useTeacherPick } from '@/features/sales/sales-money/subscribe/SalesTeacherField';
import { useSalesCustomPrice } from '@/features/sales/sales-money/subscribe/use-sales-quote';
import { useSalesSave } from '@/features/sales/sales-money/subscribe/use-sales-save';
import { useStudentPick } from '@/features/sales/sales-money/subscribe/use-student-pick';
import { useSubscribeStart } from '@/features/sales/sales-money/subscribe/use-subscribe-start';
import { useUnpaidCancel } from '@/features/sales/sales-money/subscribe/use-unpaid-cancel';
import type { SalesSubscribeStepProps } from './SalesSubscribeStep.types';
import { stepView } from './subscribe-view';
import { useSubscribePay } from './use-subscribe-pay';
import { useSubscribeSubmit } from './use-subscribe-submit';

export function useSalesSubscribeStep(props: SalesSubscribeStepProps) {
  const { students, phone = '', picked, renew = false, onSaved, onLinked } = props;
  const formId = useId();
  const { choices, studentId, form, setForm, pick } = useStudentPick({ students, picked, renew });
  const teacher = useTeacherPick(students, studentId);
  // One object per form (useLinkPay's debounce settles on it): kept in state, not useMemo.
  const pricing = usePricingBody(form);
  const way = useSubscribePay({ students, studentId, pricing, onLinked });
  const { online, pay } = way;
  const bind = chatBinding(students, { studentId, phone });
  const price = useSalesCustomPrice({ studentId: online ? '' : studentId, pricing, bind });
  const lessonsTotal = pricingLessons(pricing);
  const start = useSubscribeStart(lessonsTotal);
  const save = useSalesSave(onSaved);
  const deps = { studentId, online, pricing, lessonsTotal, bind, teacher, start, price, pay, save };
  const submit = useSubscribeSubmit(deps);
  const unpaid = useUnpaidCancel(() => [save, pay.create].forEach((m) => m.reset()));
  const startFrom = (from: string) =>
    start.patch({ startsOn: from, alreadyStarted: from < start.today });
  const ways = { onStartFrom: start.canSet ? startFrom : undefined, onCancelUnpaid: unpaid.ask };
  const setPricing = (p: Partial<PricingForm>) => setForm((f) => ({ ...f, ...p }));
  const view = stepView({
    studentId,
    online,
    canOnline: way.canOnline,
    child: way.child,
    save,
    pay,
  });
  const choice = { choices, studentId, pick };
  return {
    formId,
    choice,
    form,
    setPricing,
    teacher,
    pricing,
    way,
    bind,
    price,
    start,
    save,
    unpaid,
    ways,
    submit,
    view,
  };
}
