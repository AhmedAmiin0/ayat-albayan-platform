import { chatBinding, type PaymentLinkView, type SalesPayMethod as PayMethod } from '@ab/shared';
import { DISCOUNTS } from '@ab/money';
import { useQueryClient } from '@tanstack/react-query';
import { useId, useState, type SubmitEvent } from 'react';
import { Button, Dialog, SegmentedControl, t } from '@ab/web-kit';
import {
  askedPackage,
  CustomAmountToggle,
  CustomPriceField,
  EarlierPackage,
  PricingFields,
  pricingLessons,
} from '@/features/finance/subscriptions';
import { CancelActions } from '@/features/finance/payments';
import { useStripeFeature } from '@/features/sales/payment-links';
import { refreshAfterSalesWrite } from '@/features/sales/sales-money/api';
import { ChildPicker } from './ChildPicker';
import { LinkSaveAlert } from '@/features/sales/sales-money/payment-link/LinkSaveAlert';
import { useLinkPay } from '@/features/sales/sales-money/payment-link/use-link-pay';
import { PAY_METHODS } from './lib/pay-methods';
import { SalesCancelUnpaid } from './SalesCancelUnpaid';
import { SalesSaveAlert } from './SalesSaveAlert';
import { SalesStartField } from './SalesStartField';
import { SalesTeacherField, useTeacherPick } from './SalesTeacherField';
import { SubscribePrice } from './SubscribePrice';
import { startBody } from './lib/start-body';
import { useSalesCustomPrice } from './use-sales-quote';
import type { SalesSubscribeStepProps } from './SalesSubscribeStep.types';
import { useSalesSave } from './use-sales-save';
import { useStudentPick } from './use-student-pick';
import { useUnpaidCancel } from './use-unpaid-cancel';
import { useSubscribeStart } from './use-subscribe-start';

/** A new package or a renewal, by bank transfer or by a card link (R-ASST-01, docs/30). */
export function SalesSubscribeStep(props: SalesSubscribeStepProps) {
  const { students, phone = '', picked, renew = false, onClose, onSaved, onLinked } = props;
  const queryClient = useQueryClient();
  const formId = useId();
  const picks = useStudentPick({ students, picked, renew });
  const { choices, studentId, form, setForm, pick, pricing, chosen } = picks;
  const teacher = useTeacherPick(students, studentId);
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
  const startFrom = (from: string) => patch({ startsOn: from, alreadyStarted: from < today });
  const checked = startBody(startShown, { canSet, today, lessonsTotal });
  const start = checked.ok ? checked.body : null;
  const shown = price.quote?.afterDiscount;
  const entered = askedPackage({ pricing, start, custom: price.body, shown });
  const save = useSalesSave({ studentId, entered, child, onClose, onSaved });
  const { saving, close } = save;
  const unpaid = useUnpaidCancel(() => [save.clear, pay.create.reset].forEach((clear) => clear()));
  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    if (!chosen || saving) return;
    setError(checked.ok ? null : t.salesMoney.error[checked.code]);
    price.check();
    if (!entered) return;
    // The link never carries the chat's phone: online is for her own children only.
    if (online) return pay.submit({ ...start, ...teacher.body });
    save.send({ ...chosen, ...entered, ...teacher.body, ...bind });
  };
  const ways = { onStartFrom: canSet ? startFrom : undefined, onCancelUnpaid: unpaid.ask };
  const bankLabel = saving ? t.salesMoney.saving : t.salesMoney.saveSubscription;
  const onlineLabel = pay.create.isPending ? t.paymentLinks.creating : t.paymentLinks.create;
  return (
    <>
      <Dialog
        title={renew ? t.students.renew : t.salesMoney.newSubscription}
        onClose={close}
        held={saving}
        actions={
          <CancelActions onClose={close} busy={saving}>
            <Button
              type="submit"
              form={formId}
              disabled={!chosen || (online ? !pay.ready : save.blocked)}
            >
              {online ? onlineLabel : bankLabel}
            </Button>
          </CancelActions>
        }
      >
        <form id={formId} onSubmit={submit} noValidate>
          <fieldset className="grid min-w-0 gap-5" disabled={saving}>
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
            <SubscribePrice chosen={chosen} online={online} pay={pay} bind={bind} />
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
            <EarlierPackage made={online ? undefined : save.earlier} />
            {!online && save.error && (
              <SalesSaveAlert error={save.error} students={students} onSaved={onSaved} {...ways} />
            )}
            {online && pay.create.isError && (
              <LinkSaveAlert error={pay.create.error} {...ways} />
            )}
          </fieldset>
        </form>
      </Dialog>
      <SalesCancelUnpaid unpaid={unpaid} label={child?.name ?? ''} />
    </>
  );
}
