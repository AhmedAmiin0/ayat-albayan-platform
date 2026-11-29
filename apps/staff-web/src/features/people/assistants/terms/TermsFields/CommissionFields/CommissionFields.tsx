import { Field, Input, t } from '@ab/web-kit';
import { CurrencySelect } from '@/features/people/assistants/commissions/CurrencySelect';
import { fieldError } from '@/features/people/assistants/status';
import type { TermsFieldsProps } from '@/features/people/assistants/terms/TermsFields/TermsFields.types';
import { CommissionTypeField } from './CommissionTypeField';

export function CommissionFields({ form, errors, set, mins }: TermsFieldsProps) {
  const T = t.assistants.terms;
  const fixed = form.commType === 'fixed';
  const chosen = form.commType !== '';
  return (
    <fieldset className="grid gap-4 sm:grid-cols-2">
      <legend className="mb-2 text-sm font-semibold text-ink">{t.assistants.commission}</legend>
      <CommissionTypeField value={form.commType} onChange={(commType) => set({ commType })} />
      {chosen && (
        <Field label={fixed ? T.valueFixed : T.valuePercent} error={fieldError(errors.commValue)}>
          {(p) => (
            <Input
              {...p}
              type="text"
              inputMode="decimal"
              dir="ltr"
              value={form.commValue}
              onChange={(e) => set({ commValue: e.target.value })}
            />
          )}
        </Field>
      )}
      {fixed && (
        <CurrencySelect
          label={T.commissionCurrency}
          value={form.commCurrency}
          error={fieldError(errors.commCurrency)}
          onChange={(commCurrency) => set({ commCurrency })}
        />
      )}
      {chosen && (
        <Field label={T.commissionStartsOn} error={fieldError(errors.commStartsOn)}>
          {(p) => (
            <Input
              {...p}
              type="date"
              dir="ltr"
              min={mins?.commission}
              value={form.commStartsOn}
              onChange={(e) => set({ commStartsOn: e.target.value })}
            />
          )}
        </Field>
      )}
    </fieldset>
  );
}
