import { chatBinding, type SalesFamilyStudent } from '@ab/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { inTree, useTreeBase } from '@/core/nav/tree-base';
import {
  INITIAL_FORM,
  pricingOf,
  quoteLessons,
  renewalForm,
  type SubscribeForm,
} from '@/subscribe';
import { openTransferOf } from '@/sales-subscribe/lib/open-package-actions';
import { useTeacherPick } from '@/sales-subscribe/components/SalesTeacherPills';
import {
  useSalesCreateSubscription,
  useSalesQuote,
} from '@/sales-subscribe/hooks/use-sales-subscribe';
import type { SalesSubscribeFormProps, StartBody } from './SalesSubscribeForm.types';
import { usePayChoice } from './use-pay-choice';
import { useStartDate } from './use-start-date';

type SeedInput = Pick<SalesSubscribeFormProps, 'students' | 'studentId' | 'onPick' | 'renew'>;

/** Only the one due child starts from its last package; picking another re-seeds on a renewal. */
function useSeededForm({ students, studentId, onPick, renew = false }: SeedInput) {
  const seedOf = (id: string) => {
    const s = renew ? students.find((x) => x.id === id) : undefined;
    return s?.renew_due ? renewalForm(s.renewal) : INITIAL_FORM;
  };
  const [form, setForm] = useState(() => seedOf(studentId));
  const pick = (id: string) => {
    onPick(id);
    if (renew) setForm(seedOf(id));
  };
  const patchForm = (patch: Partial<SubscribeForm>) => setForm((f) => ({ ...f, ...patch }));
  return { form, pick, patchForm };
}

/** A quote for a picked child, not a placeholder kept from the last one. */
const isPriced = (studentId: string, quote: ReturnType<typeof useSalesQuote>) =>
  studentId !== '' && quote.isSuccess && !quote.isPlaceholderData;

const isOwnChild = (child: SalesFamilyStudent | undefined) =>
  child !== undefined && child.mine !== false;

/** The start date needs subscriptions.set_start_date; online payment is a Stripe build only. */
export function useSalesSubscribeForm(props: SalesSubscribeFormProps) {
  const { phone, students, studentId } = props;
  const seeded = useSeededForm(props);
  const teacher = useTeacherPick(students, studentId);
  const start = useStartDate();
  const base = useTreeBase();
  const pricing = pricingOf(seeded.form);
  // A child not hers (sales.renew_any, docs/16 row 38) sends the chat's phone; the link stays hers.
  const bind = chatBinding(students, { studentId, phone });
  const quote = useSalesQuote(studentId, pricing, bind);
  const lessonsTotal = quoteLessons(quote.data);
  const starts = start.check(lessonsTotal);
  const save = useSalesCreateSubscription(phone);
  const ownChild = isOwnChild(students.find((s) => s.id === studentId));
  const bankReady = isPriced(studentId, quote);
  const payment = usePayChoice({ phone, studentId, pricing, quote, save, ownChild, bankReady });
  const { online, pay, custom } = payment;
  // Its weekly days next, then the transfer; a child not hers too.
  const toCourse = (subscriptionId: string) =>
    router.replace(
      inTree(base, {
        pathname: '/inbox/sales-course',
        params: { studentId, phone, subscriptionId },
      }),
    );
  const saveBank = (body: StartBody) =>
    save.mutate(
      { studentId, pricing, ...body, ...teacher.body, ...bind, ...custom.body },
      { onSuccess: (sub) => toCourse(sub.id) },
    );
  // The link never carries the chat's phone: online is for her own children only.
  const sendLink = (body: StartBody) => pay.submit({ ...body, ...teacher.body });
  const submit = () => {
    start.setTried(true);
    if (!starts.ok) return;
    (online ? sendLink : saveBank)(starts.body);
  };
  return {
    ...seeded,
    teacher,
    start,
    starts,
    quote,
    lessonsTotal,
    payment,
    submit,
    openTransfer: openTransferOf(base, phone),
    startError: start.errorOf(starts),
  };
}
