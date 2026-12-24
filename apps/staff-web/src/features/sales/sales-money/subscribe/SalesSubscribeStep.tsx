import { chatBinding, type PaymentLinkView, type SalesPayMethod as PayMethod } from '@ab/shared';
import { DISCOUNTS } from '@ab/money';
import { useQueryClient } from '@tanstack/react-query';
import { useId, useState, type SubmitEvent } from 'react';
import { Button, Dialog, SegmentedControl, t } from '@ab/web-kit';
import {
  CustomAmountToggle,
  CustomPriceField,
  PricingFields,
  pricingLessons,
  useFormRequestId,
  usePricingBody,
} from '@/features/finance/subscriptions';
import { useStripeFeature } from '@/features/sales/payment-links';
import { refreshAfterSalesWrite } from '@/features/sales/sales-money/api';
import { ChildPicker } from './ChildPicker';
import { LinkSaveAlert } from '@/features/sales/sales-money/payment-link/LinkSaveAlert';
import { OnlinePayFields } from '@/features/sales/sales-money/payment-link/OnlinePayFields';
import { useLinkPay } from '@/features/sales/sales-money/payment-link/use-link-pay';
import { PAY_METHODS } from './lib/pay-methods';
import { SalesCancelUnpaid } from './SalesCancelUnpaid';
import { SalesQuotePreview } from './SalesQuotePreview';
import { SalesSaveAlert } from './SalesSaveAlert';
import { SalesStartField } from './SalesStartField';
import { SalesTeacherField, useTeacherPick } from './SalesTeacherField';
import { startBody } from './lib/start-body';
import { useSalesCustomPrice } from './use-sales-quote';
import type { SalesSubscribeStepProps } from './SalesSubscribeStep.types';
import { useSalesSave } from './use-sales-save';
import { useStudentPick } from './use-student-pick';
import { useUnpaidCancel } from './use-unpaid-cancel';
import { useSubscribeStart } from './use-subscribe-start';

/** One clientRequestId per open form: a retry or second tap gets the first package (R-ASST-01). */
export function SalesSubscribeStep(props: SalesSubscribeStepProps) {
  const { students, phone = '', picked, renew = false, onClose, onSaved, onLinked } = props;
  const queryClient = useQueryClient();
  const formId = useId();
  const { choices, studentId, form, setForm, pick } = useStudentPick({ students, picked, renew });
  const teacher = useTeacherPick(students, studentId);
  // One object per form (useLinkPay's debounce settles on it): kept in state, not useMemo.
  const pricing = usePricingBody(form);
  const child = students.find((s) => s.id === studentId);
  const stripe = useStripeFeature();
  const canOnline = stripe && child !== undefined && child.mine !== false;
  const [method, setMethod] = useState<PayMethod>('bank');
  const online = canOnline && method === 'online';
  const linked = async (link: PaymentLinkView) => {
    await refreshAfterSalesWrite(queryClient);
    onLinked(link);
  };
  const pay = useLinkPay({ studentId: online ? studentId : '', pricing, onCreated: linked });
  const bind = chatBinding(students, { studentId, phone });
  const price = useSalesCustomPrice({ studentId: online ? '' : studentId, pricing, bind });
  const lessonsTotal = pricingLessons(form);
  const {
    canSet,
    today,
    shown: startShown,
    usedMax,
    patch,
    error,
    setError,
  } = useSubscribeStart(lessonsTotal);
  const clientRequestId = useFormRequestId();
  const startFrom = (from: string) => patch({ startsOn: from, alreadyStarted: from < today });
  const save = useSalesSave(onSaved);
  const unpaid = useUnpaidCancel(() => [save, pay.create].forEach((m) => m.reset()));
  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    if (!studentId || !pricing || save.isPending) return;
    const checked = startBody(startShown, { canSet, today, lessonsTotal });
    setError(checked.ok ? null : t.salesMoney.error[checked.code]);
    const custom = price.check();
    if (!checked.ok || !custom) return;
    // The link never carries the chat's phone: online is for her own children only.
    if (online) return pay.submit({ ...checked.body, ...teacher.body });
    const body = { studentId, pricing, ...custom, ...checked.body, ...teacher.body, ...bind };
    save.mutate({ ...body, clientRequestId });
  };
  const ways = { onStartFrom: canSet ? startFrom : undefined, onCancelUnpaid: unpaid.ask };
  const bankLabel = save.isPending ? t.salesMoney.saving : t.salesMoney.saveSubscription;
  const onlineLabel = pay.create.isPending ? t.paymentLinks.creating : t.paymentLinks.create;
  return (
    <>
      <Dialog
        title={renew ? t.students.renew : t.salesMoney.newSubscription}
        onClose={onClose}
        actions={
          <>
            <Button type="button" variant="ghost" onClick={onClose}>
              {t.common.cancel}
            </Button>
            <Button
              type="submit"
              form={formId}
              disabled={!studentId || !pricing || (online ? !pay.ready : save.isPending)}
            >
              {online ? onlineLabel : bankLabel}
            </Button>
          </>
        }
      >
        <form id={formId} className="grid gap-5" onSubmit={submit} noValidate>
          <ChildPicker students={choices} value={studentId} onChange={pick} />
          <PricingFields
            form={form}
            discounts={DISCOUNTS}
            set={(patch) => setForm((f) => ({ ...f, ...patch }))}
            discountExtra={<CustomAmountToggle {...(online ? pay.toggle : price.toggle)} />}
          />
          {canOnline && (
            <SegmentedControl
              label={t.payments.method}
              options={PAY_METHODS}
              value={method}
              onChange={setMethod}
            />
          )}
          {studentId &&
            pricing &&
            (online ? (
              <OnlinePayFields pay={pay} />
            ) : (
              <SalesQuotePreview studentId={studentId} pricing={pricing} bind={bind} />
            ))}
          <CustomPriceField price={price} />
          {studentId && (
            <SalesTeacherField value={teacher.teacherId} onChange={teacher.setTeacher} />
          )}
          <SalesStartField
            canSet={canSet}
            today={today}
            value={startShown}
            usedMax={usedMax}
            onChange={patch}
            error={error}
          />
          {!online && save.isError && (
            <SalesSaveAlert error={save.error} students={students} onSaved={onSaved} {...ways} />
          )}
          {online && pay.create.isError && (
            <LinkSaveAlert error={pay.create.error} {...ways} />
          )}
        </form>
      </Dialog>
      <SalesCancelUnpaid unpaid={unpaid} label={child?.name ?? ''} />
    </>
  );
}
