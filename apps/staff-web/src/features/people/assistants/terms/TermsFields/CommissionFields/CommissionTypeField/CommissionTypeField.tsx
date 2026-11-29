import { ASSISTANT_COMMISSION_TYPES } from '@ab/money';
import { Field, Select, t } from '@ab/web-kit';
import type { TermsForm } from '@/features/people/assistants/terms/terms-form';
import type { CommissionTypeFieldProps } from './CommissionTypeField.types';

export function CommissionTypeField({ value, onChange }: CommissionTypeFieldProps) {
  const T = t.assistants.terms;
  return (
    <Field label={T.commissionType}>
      {(p) => (
        <Select
          {...p}
          value={value}
          onChange={(e) => onChange(e.target.value as TermsForm['commType'])}
        >
          <option value="">{T.none}</option>
          {ASSISTANT_COMMISSION_TYPES.map((k) => (
            <option key={k} value={k}>
              {T[k]}
            </option>
          ))}
        </Select>
      )}
    </Field>
  );
}
