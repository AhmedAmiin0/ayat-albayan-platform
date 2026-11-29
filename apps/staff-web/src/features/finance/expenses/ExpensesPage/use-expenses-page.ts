import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { t } from '@ab/web-kit';
import { downloadCsv } from '@/features/reporting/exports';
import {
  categoriesQuery,
  categoryLabel,
  expensesQuery,
  type ExpenseView,
} from '@/features/finance/expenses/api';
import type { ExpenseAction } from '@/features/finance/expenses/ExpenseActions';
import { csvParams, expenseTableColumns } from './ExpensesPage.helpers';
import type { ExpenseEditing } from './ExpensesPage.types';
import { useExpenseMutations } from './use-expense-mutations';

export function useExpensesPage(month: string) {
  const list = useQuery(expensesQuery(month));
  const categories = useQuery(categoriesQuery);
  const [year, setYear] = useState(false);
  const [editing, setEditing] = useState<ExpenseEditing>(null);
  const [removing, setRemoving] = useState<ExpenseView | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const { remove, confirm, receipt } = useExpenseMutations(() => setRemoving(null));
  const csv = useMutation({
    mutationFn: () => downloadCsv({ kind: 'expenses', params: csvParams(year, month) }),
  });
  const rows = list.data ?? [];
  const label = (key: string) => categoryLabel(categories.data, key);
  const act = {
    edit: (e) => setEditing(e),
    delete: (e) => setRemoving(e),
    confirm: (e) => confirm.mutate(e.id),
    receipt: (e) => receipt.mutate(e.id),
  } satisfies Record<ExpenseAction, (e: ExpenseView) => void>;
  const columns = expenseTableColumns({ rows, label, act });
  const failed = [list, confirm, receipt, csv].some((q) => q.isError);
  return {
    list,
    rows,
    columns,
    label,
    failed,
    year,
    toggleYear: () => setYear((y) => !y),
    csv,
    editing,
    setEditing,
    removing,
    setRemoving,
    remove,
    confirmRemove: () => removing && remove.mutate(removing.id),
    onSaved: () => {
      setEditing(null);
      setToast(t.expenses.saved);
    },
    toast,
    setToast,
  };
}
