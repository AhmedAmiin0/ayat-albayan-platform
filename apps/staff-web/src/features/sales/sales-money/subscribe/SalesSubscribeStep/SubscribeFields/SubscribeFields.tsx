import { DISCOUNTS } from '@ab/money';
import { SegmentedControl, t } from '@ab/web-kit';
import {
  CustomAmountToggle,
  CustomPriceField,
  PricingFields,
} from '@/features/finance/subscriptions';
import { LinkSaveAlert } from '@/features/sales/sales-money/payment-link/LinkSaveAlert';
import { OnlinePayFields } from '@/features/sales/sales-money/payment-link/OnlinePayFields';
import { ChildPicker } from '@/features/sales/sales-money/subscribe/ChildPicker';
import { PAY_METHODS } from '@/features/sales/sales-money/subscribe/lib/pay-methods';
import { SalesQuotePreview } from '@/features/sales/sales-money/subscribe/SalesQuotePreview';
import { SalesSaveAlert } from '@/features/sales/sales-money/subscribe/SalesSaveAlert';
import { SalesStartField } from '@/features/sales/sales-money/subscribe/SalesStartField';
import { SalesTeacherField } from '@/features/sales/sales-money/subscribe/SalesTeacherField';
import type { SubscribeFieldsProps } from './SubscribeFields.types';

export function SubscribeFields({ step, students, onSaved }: SubscribeFieldsProps) {
  const { choice, way, start, price } = step;
  const { pay } = way;
  const { parts } = step.view;
  return (
    <form id={step.formId} className="grid gap-5" onSubmit={step.submit} noValidate>
      <ChildPicker students={choice.choices} value={choice.studentId} onChange={choice.pick} />
      <PricingFields
        form={step.form}
        discounts={DISCOUNTS}
        set={step.setPricing}
        discountExtra={<CustomAmountToggle {...(way.online ? pay.toggle : price.toggle)} />}
      />
      {parts.methods && (
        <SegmentedControl
          label={t.payments.method}
          options={PAY_METHODS}
          value={way.method}
          onChange={way.setMethod}
        />
      )}
      {parts.link && <OnlinePayFields pay={pay} />}
      {parts.quote && (
        <SalesQuotePreview studentId={choice.studentId} pricing={step.pricing} bind={step.bind} />
      )}
      <CustomPriceField price={price} />
      {parts.teacher && (
        <SalesTeacherField value={step.teacher.teacherId} onChange={step.teacher.setTeacher} />
      )}
      <SalesStartField
        canSet={start.canSet}
        today={start.today}
        value={start.shown}
        usedMax={start.usedMax}
        onChange={start.patch}
        error={start.error}
      />
      {parts.saveError && (
        <SalesSaveAlert
          error={step.save.error}
          students={students}
          onSaved={onSaved}
          {...step.ways}
        />
      )}
      {parts.linkError && <LinkSaveAlert error={pay.create.error} {...step.ways} />}
    </form>
  );
}
