import { CustomAmountPill } from '@/payments';
import { PricingInputs } from '@/subscribe';
import { ChildPills } from '@/sales-subscribe/components/ChildPills';
import { PayMethodPills } from '@/sales-subscribe/components/PayMethodPills';
import { StartDateField } from '@/sales-subscribe/components/StartDateField';
import { SalesTeacherPills } from '@/sales-subscribe/components/SalesTeacherPills';
import { LinkCreated } from '@/sales-subscribe/payment-link/LinkCreated';
import { PriceBlock } from './PriceBlock';
import { SubmitFooter } from './SubmitFooter';
import type { SalesSubscribeFormProps } from './SalesSubscribeForm.types';
import { useSalesSubscribeForm } from './use-sales-subscribe-form';

/** The child, the package and its price, the teacher and the start day, then save or a link. */
export function SalesSubscribeForm(props: SalesSubscribeFormProps) {
  const f = useSalesSubscribeForm(props);
  const { payment, start } = f;
  if (payment.pay.link)
    return <LinkCreated link={payment.pay.link} phone={props.phone} onSent={props.onDone} />;
  return (
    <>
      <ChildPills students={props.students} value={props.studentId} onChange={f.pick} />
      <PricingInputs
        form={f.form}
        freeDiscount={false}
        onChange={f.patchForm}
        discountExtra={<CustomAmountPill {...payment.pill} />}
      />
      {payment.canOnline ? (
        <PayMethodPills value={payment.method} onChange={payment.setMethod} />
      ) : null}
      <PriceBlock form={f} />
      <SalesTeacherPills
        hidden={props.studentId === ''}
        value={f.teacher.teacherId}
        onChange={f.teacher.setTeacher}
      />
      <StartDateField
        canSet={start.canSet}
        days={start.days}
        academyToday={start.academyToday}
        draft={start.start}
        onChange={start.patchStart}
        error={f.startError}
        lessonsTotal={f.lessonsTotal}
      />
      <SubmitFooter form={f} />
    </>
  );
}
