import { PAYMENT_METHODS } from '@ab/catalog';
import { CURRENCY_ISOS } from '@ab/money';
import { CheckField } from '@/components/settings/fields/CheckField';
import { Field, Input, Select, t } from '@ab/web-kit';
import { currencySymbol } from '@/features/finance/subscriptions';
import { categoryLabel, type ExpenseCategoryView } from './api';
import type { ExpenseForm } from './expense-form';

/** The owner's tracker is in EGP; the site currencies are there for things paid abroad. */
const CURRENCIES = [...new Set(['EGP', ...CURRENCY_ISOS])];

type Props = {
  form: ExpenseForm;
  set: (patch: Partial<ExpenseForm>) => void;
  categories: readonly ExpenseCategoryView[];
  amountError?: string | undefined;
};

export function ExpenseFields({ form, set, categories, amountError }: Props) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label={t.expenses.category}>
        {(p) => (
          <Select {...p} value={form.category} onChange={(e) => set({ category: e.target.value })}>
            {categories
              .filter((c) => c.active || c.key === form.category)
              .map((c) => (
                <option key={c.key} value={c.key}>
                  {categoryLabel(categories, c.key)}
                </option>
              ))}
          </Select>
        )}
      </Field>
      <Field label={t.expenses.amount} error={amountError}>
        {(p) => (
          <Input
            {...p}
            type="text"
            inputMode="decimal"
            dir="ltr"
            value={form.amount}
            onChange={(e) => set({ amount: e.target.value })}
            required
          />
        )}
      </Field>
      <Field label={t.expenses.currency}>
        {(p) => (
          <Select {...p} value={form.currency} onChange={(e) => set({ currency: e.target.value })}>
            {CURRENCIES.map((c) => (
              <option key={c} value={c}>
                {`${currencySymbol(c)} (${c})`}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label={t.finance.paidOn}>
        {(p) => (
          <Input
            {...p}
            type="date"
            dir="ltr"
            value={form.paidOn}
            onChange={(e) => set({ paidOn: e.target.value })}
          />
        )}
      </Field>
      <Field label={t.finance.vendor}>
        {(p) => (
          <Input {...p} value={form.vendor} onChange={(e) => set({ vendor: e.target.value })} />
        )}
      </Field>
      <Field label={t.payments.method}>
        {(p) => (
          <Select
            {...p}
            value={form.method}
            onChange={(e) => set({ method: e.target.value as ExpenseForm['method'] })}
          >
            <option value="">—</option>
            {PAYMENT_METHODS.map((m) => (
              <option key={m} value={m}>
                {t.enums.paymentMethod[m]}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label={t.expenses.note}>
        {(p) => <Input {...p} value={form.note} onChange={(e) => set({ note: e.target.value })} />}
      </Field>
      <CheckField
        label={t.finance.recurringLabel}
        checked={form.recurring}
        onChange={(v) => set({ recurring: v })}
        hint={t.finance.recurringHint}
      />
    </div>
  );
}
