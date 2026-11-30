import type { ExpenseView } from '@/features/finance/expenses/api';

export interface ExpenseDialogProps {
  month: string;
  expense: ExpenseView | null;
  onClose: () => void;
  onSaved: () => void;
}
