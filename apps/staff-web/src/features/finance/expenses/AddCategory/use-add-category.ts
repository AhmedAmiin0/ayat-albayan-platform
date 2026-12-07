import type { ExpenseCategoryCreate } from '@ab/money';
import { useSelector } from '@tanstack/react-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { t, useAppForm } from '@ab/web-kit';
import { moneyKeys } from '@/features/finance/keys';
import { apiErrorText } from '@/features/finance/subscriptions';
import { addCategory } from '@/features/finance/expenses/api';
import type { AddCategoryProps } from './AddCategory.types';

/**
 * It sits inside the expense form, so it is no form of its own (a nested form is invalid HTML):
 * its button sends the values and a refusal shows on its own line.
 */
export function useAddCategory({ onAdded }: AddCategoryProps) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const add = useMutation({
    mutationFn: addCategory,
    onSuccess: async (c) => {
      await queryClient.invalidateQueries({ queryKey: moneyKeys.expenseCategories() });
      onAdded(c.key);
      setOpen(false);
    },
  });
  const form = useAppForm({
    defaultValues: { labelAr: '', key: '' },
    onSubmit: ({ value }) => add.mutate(bodyOf(value)),
  });
  const blank = useSelector(form.store, (s) => !s.values.labelAr.trim() || !s.values.key);
  return {
    form,
    open,
    onOpen: () => setOpen(true),
    onAdd: () => void form.handleSubmit(),
    off: add.isPending || blank,
    refusal: add.isError ? apiErrorText(add.error, t.finance.error) : null,
  };
}

function bodyOf(value: ExpenseCategoryCreate): ExpenseCategoryCreate {
  return { key: value.key, labelAr: value.labelAr.trim() };
}
