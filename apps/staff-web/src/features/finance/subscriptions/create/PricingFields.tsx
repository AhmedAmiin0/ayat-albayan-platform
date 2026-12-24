import {
  CUSTOM_COUNT_MAX,
  CUSTOM_COUNT_MIN,
  durationFromText,
  durationsOf,
  PACKAGE_IDS,
  SITE_COUNTRIES,
} from '@ab/money';
import type { ReactNode } from 'react';
import { Field, Input, Select, SegmentedControl, t } from '@ab/web-kit';
import { durationLabel, packageCopy } from '@/features/finance/pricing/format';
import { packageChange, type PricingForm } from './pricing-form';

type Props = {
  form: PricingForm;
  set: (patch: Partial<PricingForm>) => void;
  /** Only these discounts as pills (sales: the site's 0/5/10/15 %); omitted = a free 0–100 number. */
  discounts?: readonly number[];
  discountExtra?: ReactNode;
};

const discountLabel = (d: number) =>
  t.pricing.discounts[`${d}` as keyof typeof t.pricing.discounts] ?? `${d}%`;

/** Package, count, duration, discount and country: the calculator's inputs, never a price. */
export function PricingFields({ form, set, discounts, discountExtra }: Props) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label={t.subscriptions.package}>
        {(p) => (
          <Select
            {...p}
            value={form.pkg}
            onChange={(e) => set(packageChange(e.target.value as PricingForm['pkg'], form.duration))}
          >
            {PACKAGE_IDS.map((id) => (
              <option key={id} value={id}>
                {packageCopy(id).name}
              </option>
            ))}
            <option value="custom">{t.pricing.customLabel}</option>
          </Select>
        )}
      </Field>
      {form.pkg === 'custom' && (
        <Field label={t.pricing.customCount}>
          {(p) => (
            <Input
              {...p}
              type="number"
              dir="ltr"
              min={CUSTOM_COUNT_MIN}
              max={CUSTOM_COUNT_MAX}
              value={form.count}
              onChange={(e) => set({ count: Number(e.target.value) })}
            />
          )}
        </Field>
      )}
      <Field
        label={t.subscriptions.duration}
        {...(form.duration === null ? { hint: t.pricing.durationOpen } : {})}
      >
        {(p) => (
          <Select
            {...p}
            value={form.duration ?? ''}
            onChange={(e) => set({ duration: durationFromText(form.pkg, e.target.value) })}
          >
            {form.duration === null && (
              <option value="" disabled>
                {t.pricing.durationLabel}
              </option>
            )}
            {durationsOf(form.pkg).map((d) => (
              <option key={d} value={d}>
                {durationLabel(d)}
              </option>
            ))}
          </Select>
        )}
      </Field>
      {discounts ? (
        <div className="grid gap-1.5">
          <span className="text-sm font-medium text-ink">{t.subscriptions.discount}</span>
          <div className="flex flex-wrap items-center gap-2">
            <SegmentedControl
              label={t.subscriptions.discount}
              options={discounts.map((d) => ({ value: String(d), label: discountLabel(d) }))}
              value={String(form.discount)}
              onChange={(v) => set({ discount: Number(v) })}
            />
            {discountExtra}
          </div>
        </div>
      ) : (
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
      )}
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
