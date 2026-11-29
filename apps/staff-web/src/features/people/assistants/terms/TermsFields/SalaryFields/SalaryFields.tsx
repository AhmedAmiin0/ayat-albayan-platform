import { Field, Input, t } from '@ab/web-kit';
import { CurrencySelect } from '@/features/people/assistants/commissions/CurrencySelect';
import { fieldError } from '@/features/people/assistants/status';
import type { TermsFieldsProps } from '@/features/people/assistants/terms/TermsFields/TermsFields.types';

export function SalaryFields({ form, errors, set, mins }: TermsFieldsProps) {
  const T = t.assistants.terms;
  return (
    <fieldset className="grid gap-4 sm:grid-cols-3">
      <legend className="mb-2 text-sm font-semibold text-ink">{t.assistants.salary}</legend>
      <Field label={T.salaryAmount} error={fieldError(errors.salaryAmount)}>
        {(p) => (
          <Input
            {...p}
            type="text"
            inputMode="decimal"
            dir="ltr"
            value={form.salaryAmount}
            onChange={(e) => set({ salaryAmount: e.target.value })}
          />
        )}
      </Field>
      <CurrencySelect
        label={T.salaryCurrency}
        value={form.salaryCurrency}
        onChange={(salaryCurrency) => set({ salaryCurrency })}
      />
      <Field label={T.salaryStartsOn} error={fieldError(errors.salaryStartsOn)}>
        {(p) => (
          <Input
            {...p}
            type="date"
            dir="ltr"
            min={mins?.salary}
            value={form.salaryStartsOn}
            onChange={(e) => set({ salaryStartsOn: e.target.value })}
          />
        )}
      </Field>
    </fieldset>
  );
}
