import { mappedRouteForm, uploadOnce } from '@ab/client-core';
import { expenseRoutes } from '@ab/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { t, useAppForm, useUploadMaxBytes } from '@ab/web-kit';
import { paidAtDay } from '@/features/finance/payments';
import { MONEY_KEY, moneyFormText } from '@/features/finance/subscriptions';
import {
  categoriesQuery,
  saveExpense,
  uploadExpenseReceipt,
  type ExpenseBody,
} from '@/features/finance/expenses/api';
import {
  expenseBody,
  expenseForm,
  newExpenseDay,
} from '@/features/finance/expenses/expense-form';
import { expenseIssues } from './expense-issues';
import type { ExpenseDialogProps, ExpenseValues } from './ExpenseDialog.types';

const messages = () => ({
  required: t.common.required,
  invalid: t.payments.mobile.amountInvalid,
  ...moneyFormText({ ...t.expenses.error, ...t.finance.error, ...t.payments.error }),
});

const startValues = ({ expense, month }: ExpenseDialogProps): ExpenseValues => ({
  ...expenseForm(expense, expense ? '' : newExpenseDay({ month, today: paidAtDay() })),
  file: null,
});

/** Add or edit an expense (R-RPT-02); a picked receipt is uploaded once, then the expense saved. */
export function useExpenseDialog(props: ExpenseDialogProps) {
  const { expense, month, onSaved } = props;
  const queryClient = useQueryClient();
  const categories = useQuery(categoriesQuery);
  const maxBytes = useUploadMaxBytes();
  const [receiptOnce] = useState(() => uploadOnce<File>());
  const save = useMutation({
    mutationFn: async ({ body, file }: { body: ExpenseBody; file: File | null }) => {
      const receiptPath = file && (await receiptOnce(file, () => uploadExpenseReceipt(file)));
      const receipt = receiptPath ? { receiptPath } : {};
      return saveExpense({ id: expense?.id ?? null, body: { ...body, ...receipt } });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: MONEY_KEY });
      onSaved();
    },
  });
  const form = useAppForm(
    mappedRouteForm({
      route: expenseRoutes.create,
      defaultValues: startValues(props),
      check: (values: ExpenseValues) => expenseIssues(values, maxBytes),
      send: (body) => send(body),
      toBody: (values: ExpenseValues) => {
        const checked = expenseBody(values, expense?.month ?? month);
        return checked.ok ? checked.body : null;
      },
    }),
  );
  function send(body: ExpenseBody): Promise<unknown> {
    return save.mutateAsync({ body, file: form.state.values.file });
  }
  return {
    form,
    formId: useId(),
    messages: messages(),
    categories: categories.data ?? [],
    title: expense ? t.common.edit : t.expenses.add,
  };
}
