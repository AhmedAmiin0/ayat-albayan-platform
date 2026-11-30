import { uploadOnce } from '@ab/client-core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useId, useState, type SubmitEvent } from 'react';
import { t, useUploadMaxBytes } from '@ab/web-kit';
import { paidAtDay, receiptProblem } from '@/features/finance/payments';
import { MONEY_KEY } from '@/features/finance/subscriptions';
import {
  categoriesQuery,
  saveExpense,
  uploadExpenseReceipt,
} from '@/features/finance/expenses/api';
import {
  expenseBody,
  expenseForm,
  type ExpenseForm,
} from '@/features/finance/expenses/expense-form';
import type { ExpenseDialogProps } from './ExpenseDialog.types';

type SaveBody = Parameters<typeof saveExpense>[0]['body'];

function useSaveExpense({ expense, onSaved }: ExpenseDialogProps, file: File | null) {
  const queryClient = useQueryClient();
  const [receiptOnce] = useState(() => uploadOnce<File>());
  return useMutation({
    mutationFn: async (body: SaveBody) => {
      let receiptPath: string | undefined;
      if (file) {
        receiptPath = await receiptOnce(file, () => uploadExpenseReceipt(file));
      }
      return saveExpense({
        id: expense?.id ?? null,
        body: { ...body, ...(receiptPath ? { receiptPath } : {}) },
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: MONEY_KEY });
      onSaved();
    },
  });
}

export function useExpenseDialog(props: ExpenseDialogProps) {
  const { month, expense } = props;
  const formId = useId();
  const categories = useQuery(categoriesQuery);
  const maxBytes = useUploadMaxBytes();
  const [form, setForm] = useState<ExpenseForm>(() =>
    expenseForm(expense, expense ? '' : paidAtDay()),
  );
  const [amountError, setAmountError] = useState<string | undefined>();
  const [file, setFile] = useState<File | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const save = useSaveExpense(props, file);
  const expenseMonth = expense?.month ?? month;
  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    const bad = receiptProblem(file, maxBytes);
    setProblem(bad && t.payments.error[bad]);
    const r = expenseBody(form, expenseMonth);
    setAmountError(r.ok ? undefined : r.errors.amount);
    if (r.ok && !bad) save.mutate(r.body);
  };
  const patch = (p: Partial<ExpenseForm>) => setForm((f) => ({ ...f, ...p }));
  return {
    formId,
    categories: categories.data ?? [],
    form,
    patch,
    amountError,
    file,
    setFile,
    problem,
    save,
    submit,
    errors: { ...t.expenses.error, ...t.finance.error, ...t.payments.error },
  };
}
