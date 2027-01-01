import { useServerNow } from '@ab/client-core';
import { chatBinding, type SalesFamilyStudent, type SalesPayMethod as PayMethod } from '@ab/shared';
import { RIYADH_TZ } from '@ab/time';
import { useState } from 'react';
import { useHolds, Button } from '@ab/mobile-kit';
import { useTreeBase } from '@/core/nav/tree-base';
import { CustomAmountPill } from '@/payments';
import { EarlierPackage, expectedPriceOf, OpenPackageError, quoteLessons, renewalForm, useCustomPrice } from '@/subscribe';
import { PricingInputs } from '@/subscribe/PricingInputs';
import { INITIAL_FORM, pricingOf, startDays } from '@/subscribe/subscribe-form';
import { localDate } from '@/today';
import { ChildPills } from './ChildPills';
import { PayMethodPills } from './PayMethodPills';
import {
  openCourseOf,
  openTransferOf,
  salesCancelUnpaid,
  startFrom,
} from '@/sales-subscribe/lib/open-package-actions';
import { packageErrorText, salesErrorText } from '@/sales-subscribe/lib/sales-errors';
import { checkStart, type StartDraft } from '@/sales-subscribe/lib/start-date';
import { subscribeWords } from '@/sales-subscribe/lib/subscribe-words';
import { StartDateField } from './StartDateField';
import { useTeacherPick } from '@/sales-subscribe/hooks/use-teacher-pick';
import { SubscribePrice } from './SubscribePrice';
import { SalesTeacherPills } from './SalesTeacherPills';
import { useSalesCreateSubscription, useSalesQuote } from '@/sales-subscribe/hooks/use-sales-subscribe';
import { LinkCreated } from '@/sales-subscribe/payment-link/LinkCreated';
import { linkErrorText } from '@/sales-subscribe/payment-link/link-text';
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
  const now = useServerNow();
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
  const starts = checkStart(start, { canSet, today: academyToday, lessonsTotal });
  const onSaved = openCourseOf(base, phone);
  const priced = studentId !== '' && quote.isSuccess && !quote.isPlaceholderData;
  const stripe = useStripeOn();
  const canOnline = stripe && child !== undefined && child.mine !== false;
  const [method, setMethod] = useState<PayMethod>('bank');
  const online = canOnline && method === 'online';
  const pay = useLinkPay({ studentId: online ? studentId : '', pricing, phone });
  // The custom amount sets the bank-transfer package price; the link has its own.
  const custom = useCustomPrice(quote.data);
  const price = { ...custom.body, ...expectedPriceOf(quote.data) };
  const entered = pricing && { pricing, ...(starts.ok && starts.body), ...price };
  const save = useSalesCreateSubscription({ phone, studentId, child, entered, onSaved });
  const pill = online
    ? { on: pay.custom, onChange: pay.setCustom }
    : { on: custom.on, onChange: custom.setOn };
  if (pay.link) return <LinkCreated link={pay.link} phone={phone} onSent={onDone} />;
  const submit = () => {
    setTried(true);
    if (!starts.ok || !pricing) return;
    const extra = { ...starts.body, ...teacher.body };
    // The link never carries the chat's phone: online is for her own children only.
    if (online) pay.submit(extra);
    else save.send({ studentId, pricing, ...extra, ...bind, ...price });
  };
  const openTransfer = openTransferOf(base, phone);
  const onTheWay = { saving: save.saving, creating: pay.create.isPending };
  const failed = online ? pay.error : save.error;

  return (
    <>
      <ChildPills students={students} value={studentId} onChange={pick} disabled={save.saving} />
      <PricingInputs
        form={form}
        freeDiscount={false}
        onChange={(patch) => setForm((f) => ({ ...f, ...patch }))}
        discountExtra={<CustomAmountPill {...pill} />}
      />
      {canOnline ? <PayMethodPills value={method} onChange={setMethod} /> : null}
      <SubscribePrice pricing={pricing} online={online} pay={pay} quote={quote} custom={custom} />
      <SalesTeacherPills hidden={studentId === ''} pick={teacher} />
      <StartDateField
        canSet={canSet}
        days={[...startDays(now, RIYADH_TZ), start.day].sort()}
        academyToday={academyToday}
        draft={start}
        onChange={(patch) => setStart((d) => ({ ...d, ...patch }))}
        error={tried && !starts.ok ? starts.error : undefined}
        lessonsTotal={lessonsTotal}
      />
      <EarlierPackage made={online ? undefined : save.earlier} />
      {failed ? (
        <OpenPackageError
          error={failed}
          text={online ? linkErrorText(failed, salesErrorText(failed)) : packageErrorText(failed)}
          onOpen={openTransfer}
          {...(canSet ? { onStartFrom: startFrom(setStart) } : {})}
          cancelUnpaid={salesCancelUnpaid(phone, online ? pay.reset : save.clear)}
        />
      ) : null}
      <Button
        label={subscribeWords({ online, ...onTheWay })}
        busy={onTheWay.saving || onTheWay.creating || (!online && save.saved !== undefined)}
        disabled={online ? !pay.priced : !priced || !custom.ok}
        onPress={submit}
      />
    </>
  );
}
