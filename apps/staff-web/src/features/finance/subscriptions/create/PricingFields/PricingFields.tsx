import { PRICING_DURATIONS, SITE_COUNTRIES } from '@ab/money';
import { Field, Select, t } from '@ab/web-kit';
import { durationLabel } from '@/features/finance/pricing';
import type { PricingForm } from '@/features/finance/subscriptions/create/pricing-form';
import { DiscountField } from './DiscountField';
import { PackageField } from './PackageField';
import type { PricingFieldsProps } from './PricingFields.types';

/** Package, count, duration, discount and country: the calculator's inputs, never a price. */
export function PricingFields({ form, set, discounts, discountExtra }: PricingFieldsProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <PackageField form={form} set={set} />
      <Field
        label={t.subscriptions.duration}
        hint={form.pkg === 'weekly' ? t.pricing.fixedDuration : undefined}
      >
        {(p) => (
          <Select
            {...p}
            value={form.duration}
            disabled={form.pkg === 'weekly'}
            onChange={(e) => set({ duration: Number(e.target.value) as PricingForm['duration'] })}
          >
            {PRICING_DURATIONS.map((d) => (
              <option key={d} value={d}>
                {durationLabel(d)}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <DiscountField form={form} set={set} discounts={discounts} extra={discountExtra} />
      <Field label={t.subscriptions.country}>
        {(p) => (
          <Select
            {...p}
            value={form.country}
            onChange={(e) => set({ country: e.target.value as PricingForm['country'] })}
          >
            <option value="">{t.subscriptions.guardianCountry}</option>
            {SITE_COUNTRIES.map((c) => (
              <option key={c} value={c}>
                {t.pricing.countries[c]}
              </option>
            ))}
          </Select>
        )}
      </Field>
    </div>
  );
}
