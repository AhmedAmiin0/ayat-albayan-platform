import { CUSTOM_COUNT_MAX, CUSTOM_COUNT_MIN, PACKAGE_IDS } from '@ab/money';
import { Field, Input, Select, t } from '@ab/web-kit';
import { packageCopy } from '@/features/finance/pricing';
import type { PricingForm } from '@/features/finance/subscriptions/create/pricing-form';
import type { PackageFieldProps } from './PackageField.types';

/** The package, and the lesson count of a custom one. */
export function PackageField({ form, set }: PackageFieldProps) {
  return (
    <>
      <Field label={t.subscriptions.package}>
        {(p) => (
          <Select
            {...p}
            value={form.pkg}
            onChange={(e) => set({ pkg: e.target.value as PricingForm['pkg'] })}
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
    </>
  );
}
