import { router } from 'expo-router';
import { useState } from 'react';
import { currentMonth } from '@/finance/shared/month';
import { useExpenseCategories, useExpenses } from '@/finance/shared/queries';

export function useExpensesScreen() {
  const [month, setMonth] = useState(currentMonth());
  const [adding, setAdding] = useState(false);
  const [saved, setSaved] = useState(false);
  const expenses = useExpenses(month);
  const categories = useExpenseCategories();
  return {
    month,
    setMonth,
    adding,
    saved,
    expenses,
    rows: expenses.data ?? [],
    cats: categories.data,
    goBack: () => (adding ? setAdding(false) : router.back()),
    onAdded: () => {
      setAdding(false);
      setSaved(true);
    },
    startAdding: () => {
      setSaved(false);
      setAdding(true);
    },
    refresh: () => void expenses.refetch(),
  };
}
