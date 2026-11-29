import { Field, Input, SegmentedControl, t } from '@ab/web-kit';
import type { DiscountFieldProps } from './DiscountField.types';

const discountNames = new Map(Object.entries(t.pricing.discounts));

const discountLabel = (d: number) => discountNames.get(`${d}`) ?? `${d}%`;

/** The discount as pills when `discounts` is set, else a free 0–100 number. */
export function DiscountField({ form, set, discounts, extra }: DiscountFieldProps) {
  if (!discounts)
    return (
      <Field label={t.subscriptions.discount}>
        {(p) => (
          <Input
            {...p}
            type="number"
            dir="ltr"
            min={0}
            max={100}
            value={form.discount}
            onChange={(e) => set({ discount: Number(e.target.value) })}
          />
        )}
      </Field>
    );
  return (
    <div className="grid gap-1.5">
      <span className="text-sm font-medium text-ink">{t.subscriptions.discount}</span>
      <div className="flex flex-wrap items-center gap-2">
        <SegmentedControl
          label={t.subscriptions.discount}
          options={discounts.map((d) => ({ value: String(d), label: discountLabel(d) }))}
          value={String(form.discount)}
          onChange={(v) => set({ discount: Number(v) })}
        />
        {extra}
      </div>
    </div>
  );
}
