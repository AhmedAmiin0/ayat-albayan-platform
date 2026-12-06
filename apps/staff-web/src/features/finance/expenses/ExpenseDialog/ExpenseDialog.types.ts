import type { ExpenseView } from '@/features/finance/expenses/api';
import type { ExpenseForm } from '@/features/finance/expenses/expense-form';

export interface ExpenseDialogProps {
  month: string;
  expense: ExpenseView | null;
  onClose: () => void;
  onSaved: () => void;
}

export type ExpenseValues = ExpenseForm & { file: File | null };
