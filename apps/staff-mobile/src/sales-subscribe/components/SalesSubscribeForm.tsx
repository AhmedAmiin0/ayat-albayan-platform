import { chatBinding, isRenewalChild, type SalesFamilyStudent, type SalesPayMethod as PayMethod } from '@ab/shared';
import { RIYADH_TZ } from '@ab/time';
import { router } from 'expo-router';
import { useState } from 'react';
import { useHolds, t, Button } from '@ab/mobile-kit';
import { inTree, useTreeBase } from '@/core/nav/tree-base';
import { CustomAmountPill } from '@/payments';
import { CustomPriceField, OpenPackageError, quoteLessons, renewalForm, useCustomPrice } from '@/subscribe';
import { PricingInputs } from '@/subscribe/PricingInputs';
import { INITIAL_FORM, pricingOf, startDays } from '@/subscribe/subscribe-form';
import { localDate } from '@/today';
import { ChildPills } from './ChildPills';
import { PayMethodPills } from './PayMethodPills';
import { SalesPriceSection } from './SalesPriceSection';
import { openTransferOf, salesCancelUnpaid, startFrom } from '@/sales-subscribe/lib/open-package-actions';
import { salesErrorText } from '@/sales-subscribe/lib/sales-errors';
import { checkStart, renewalDraft, type StartDraft } from '@/sales-subscribe/lib/start-date';
import { StartDateField } from './StartDateField';
import { SalesTeacherPills, useTeacherPick } from './SalesTeacherPills';
import { useSalesCreateSubscription, useSalesQuote } from '@/sales-subscribe/hooks/use-sales-subscribe';
import { LinkCreated } from '@/sales-subscribe/payment-link/LinkCreated';
import { linkErrorText } from '@/sales-subscribe/payment-link/link-text';
import { OnlinePrice } from '@/sales-subscribe/payment-link/OnlinePrice';
import { useLinkPay } from '@/sales-subscribe/payment-link/use-link-pay';
import { useStripeOn } from '@/sales-subscribe/payment-link/use-stripe';

interface SalesSubscribeFormProps {
  phone: string;
  /** Her students of the family (at least one). */
  students: readonly SalesFamilyStudent[];
  /** The picked child, '' = none yet; the screen holds it (its title follows the child). */
  studentId: string;
  onPick: (id: string) => void;
  /** A due child starts from its `renewal`, still editable. */
  renew?: boolean;
  /** Back to the chat once a payment link's text is in its box. */
  onDone: () => void;
}

const pl = t.paymentLinks;

/** The start date needs subscriptions.set_start_date; online payment is a Stripe build only. */
export function SalesSubscribeForm({ phone, students, studentId, onPick, renew = false, onDone }: SalesSubscribeFormProps) {
  const child = students.find((s) => s.id === studentId);
  // Only the one due child starts from its last package.
  const seedOf = (id: string) => {
    const s = renew ? students.find((x) => x.id === id) : undefined;
    return s?.renew_due ? renewalForm(s.renewal) : INITIAL_FORM;
  };
  const [form, setForm] = useState(() => seedOf(studentId));
  const teacher = useTeacherPick(students, studentId);
  const pick = (id: string) => {
    onPick(id);
    if (renew) setForm(seedOf(id));
  };
  const [now] = useState(() => new Date());
  // The academy's (Riyadh) day everywhere: the API checks the start against it, whatever the family's zone.
  // academy day (docs/34 b): a subscription starts on an academy day.
  const academyToday = localDate(now, RIYADH_TZ);
  const canSet = useHolds('subscriptions.set_start_date');
  const [start, setStart] = useState<StartDraft>({ day: academyToday, alreadyStarted: false, past: academyToday, usedBefore: 0 });
  const [tried, setTried] = useState(false);
  const base = useTreeBase();
  const pricing = pricingOf(form);
  // A child not hers (sales.renew_any, docs/16 row 38): the chat's phone rides along; the payment link stays hers.
  const bind = chatBinding(students, { studentId, phone });
  const quote = useSalesQuote(studentId, pricing, bind);
  const lessonsTotal = quoteLessons(quote.data);
  const renewal = isRenewalChild(child);
  const draft = renewalDraft(start, renewal);
  const starts = checkStart(draft, { canSet, today: academyToday, lessonsTotal });
  const save = useSalesCreateSubscription(phone);
  const priced = studentId !== '' && quote.isSuccess && !quote.isPlaceholderData;
  const stripe = useStripeOn();
  const canOnline = stripe && child !== undefined && child.mine !== false;
  const [method, setMethod] = useState<PayMethod>('bank');
  const online = canOnline && method === 'online';
  const pay = useLinkPay({ studentId: online ? studentId : '', pricing, phone });
  // The custom amount sets the bank-transfer package price; the link has its own.
  const custom = useCustomPrice(quote.data);
  const pill = online
    ? { on: pay.custom, onChange: pay.setCustom }
    : { on: custom.on, onChange: custom.setOn };
  if (pay.link) return <LinkCreated link={pay.link} phone={phone} onSent={onDone} />;
  const submit = () => {
    setTried(true);
    if (!starts.ok) return;
    // The link never carries the chat's phone: online is for her own children only.
    if (online) pay.submit({ ...starts.body, ...teacher.body });
    else save.mutate(
      { studentId, pricing, ...starts.body, ...teacher.body, ...bind, ...custom.body },
      {
        // Its weekly days next, then the transfer; a child not hers too.
        onSuccess: (sub) =>
          router.replace(inTree(base, { pathname: '/inbox/sales-course', params: { studentId, phone, subscriptionId: sub.id } })),
      },
    );
  };
  const openTransfer = openTransferOf(base, phone);
  const busy = online ? pay.create.isPending : save.isPending;
  const failed = online ? pay.error : save.error;

  return (
    <>
      <ChildPills students={students} value={studentId} onChange={pick} />
      <PricingInputs
        form={form}
        freeDiscount={false}
        onChange={(patch) => setForm((f) => ({ ...f, ...patch }))}
        discountExtra={<CustomAmountPill {...pill} />}
      />
      {canOnline ? <PayMethodPills value={method} onChange={setMethod} /> : null}
      {online ? (
        <OnlinePrice pay={pay} />
      ) : (
        <>
          <SalesPriceSection quote={quote} />
          <CustomPriceField price={custom} />
        </>
      )}
      <SalesTeacherPills hidden={studentId === ''} value={teacher.teacherId} onChange={teacher.setTeacher} />
      <StartDateField
        canSet={canSet}
        days={[...startDays(now, RIYADH_TZ), start.day].sort()}
        academyToday={academyToday}
        draft={draft}
        renewal={renewal}
        onChange={(patch) => setStart((d) => ({ ...d, ...patch }))}
        error={tried && !starts.ok ? starts.error : undefined}
        lessonsTotal={lessonsTotal}
      />
      {failed ? (
        <OpenPackageError
          error={failed}
          text={online ? linkErrorText(failed, salesErrorText(failed)) : salesErrorText(failed)}
          onOpen={openTransfer}
          {...(canSet ? { onStartFrom: startFrom(setStart) } : {})}
          cancelUnpaid={salesCancelUnpaid(phone, online ? pay.reset : save.reset)}
        />
      ) : null}
      <Button
        label={online ? (busy ? pl.creating : pl.create) : busy ? t.salesMoney.saving : t.salesMoney.saveSubscription}
        busy={busy || (!online && save.isSuccess)}
        disabled={online ? !pay.priced : !priced || !custom.ok}
        onPress={submit}
      />
    </>
  );
}
