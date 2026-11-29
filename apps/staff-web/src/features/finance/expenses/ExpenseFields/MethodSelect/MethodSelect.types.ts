import type { ExpenseForm } from '@/features/finance/expenses/expense-form';

export interface MethodSelectProps {
  value: ExpenseForm['method'];
  onChange: (method: ExpenseForm['method']) => void;
}
