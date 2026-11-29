import { RadioChips, t } from '@ab/web-kit';
import type { LinkTargetFieldProps } from './LinkTargetField.types';
import { targetOptions } from './target-options';

/** Offered only while the student has an open unpaid package. */
export function LinkTargetField({ open, value, onChange }: LinkTargetFieldProps) {
  const options = targetOptions(open);
  if (open.length === 0) return null;
  return (
    <RadioChips
      name="payment-link-target"
      legend={t.paymentLinks.target.label}
      options={options}
      value={value}
      onChange={onChange}
    />
  );
}
