import { View } from 'react-native';
import { t, Button, Field, ErrorLine } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import { AmountField } from '@/payments';
import { PaidDayPicker } from '@/core/ui/form/PaidDayPicker';
import { ReceiptPicker } from '@/core/ui/form/ReceiptPicker';
import type { ExpenseDraft } from '@/finance/expenses/expense-draft';
import { financeErrorText } from '@/finance/shared/errors';
import type { ExpenseFormProps } from './ExpenseForm.types';
import { PickGroup } from './PickGroup';
import { useExpenseForm } from './use-expense-form';

export function ExpenseForm(props: ExpenseFormProps) {
  const { now, add, draft, set, shown, methods, categoryItems, toggleMethod, save } =
    useExpenseForm(props);
  return (
    <View style={{ gap: 20 }}>
      <PickGroup
        label={t.expenses.category}
        required
        items={categoryItems}
        value={draft.category}
        onChange={(category) => set({ category })}
        error={shown.category}
      />
      <AmountField
        value={draft.amountText}
        onChange={(amountText) => set({ amountText })}
        currency="EGP"
        {...(shown.amount ? { error: shown.amount } : {})}
      />
      <Note>{t.mobileFinance.expenses.currencyNote}</Note>
      <PaidDayPicker daysAgo={draft.daysAgo} onChange={(daysAgo) => set({ daysAgo })} now={now} />
      <Field
        label={t.finance.vendor}
        value={draft.vendor}
        onChangeText={(vendor) => set({ vendor })}
        maxLength={200}
      />
      <PickGroup
        label={t.payments.method}
        items={methods}
        value={draft.method ?? ('' as ExpenseDraft['method'] & string)}
        onChange={toggleMethod}
      />
      <Field
        label={t.expenses.note}
        value={draft.note}
        onChangeText={(note) => set({ note })}
        maxLength={500}
      />
      <ReceiptPicker receipt={draft.receipt} onChange={(receipt) => set({ receipt })} />
      {add.isError ? <ErrorLine message={financeErrorText(add.error)} /> : null}
      <Button
        label={add.isPending ? t.earnings.saving : t.mobileFinance.expenses.save}
        busy={add.isPending}
        onPress={save}
      />
    </View>
  );
}
