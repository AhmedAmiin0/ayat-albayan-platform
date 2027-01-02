import { durationFromText, durationsOf } from '@ab/money';
import { Field, Select, t } from '@ab/web-kit';
import { durationLabel } from '@/features/finance/pricing';
import type { DurationFieldProps } from './DurationField.types';

/** The lengths the package is sold at; while none is chosen it asks for one and says why. */
export function DurationField({ pkg, value, onChange }: DurationFieldProps) {
  const open = value === null;
  return (
    <Field label={t.subscriptions.duration} {...(open ? { hint: t.pricing.durationOpen } : {})}>
      {(p) => (
        <Select
          {...p}
          value={value ?? ''}
          onChange={(e) => onChange(durationFromText(pkg, e.target.value))}
        >
          {open && (
            <option value="" disabled>
              {t.pricing.durationLabel}
            </option>
          )}
          {durationsOf(pkg).map((d) => (
            <option key={d} value={d}>
              {durationLabel(d)}
            </option>
          ))}
        </Select>
      )}
    </Field>
  );
}
