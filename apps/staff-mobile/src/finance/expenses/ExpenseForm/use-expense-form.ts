import { PAYMENT_METHODS } from '@ab/catalog';
import { useState } from 'react';
import { t, useNow } from '@ab/mobile-kit';
import { activeCategories, categoryLabel } from '@/finance/expenses/categories';
import { checkExpense, emptyExpense, type ExpenseDraft } from '@/finance/expenses/expense-draft';
import { useAddExpense } from '@/finance/expenses/use-add-expense';
import type { ExpenseFormProps } from './ExpenseForm.types';

export function useExpenseForm({ categories, onDone }: ExpenseFormProps) {
  const now = useNow();
  const add = useAddExpense();
  const [draft, setDraft] = useState<ExpenseDraft>(emptyExpense());
  const [tried, setTried] = useState(false);
  const set = (patch: Partial<ExpenseDraft>) => setDraft((d) => ({ ...d, ...patch }));
  const { errors, ok } = checkExpense(draft);
  return {
    now,
    add,
    draft,
    set,
    shown: tried ? errors : {},
    methods: PAYMENT_METHODS.map((m) => ({ value: m, label: t.enums.paymentMethod[m] })),
    categoryItems: activeCategories(categories).map((c) => ({
      value: c.key,
      label: categoryLabel(categories, c.key),
    })),
    toggleMethod: (method: ExpenseDraft['method']) =>
      set({ method: method === draft.method ? null : method }),
    save: () => {
      setTried(true);
      if (ok) add.mutate(draft, { onSuccess: onDone });
    },
  };
}
