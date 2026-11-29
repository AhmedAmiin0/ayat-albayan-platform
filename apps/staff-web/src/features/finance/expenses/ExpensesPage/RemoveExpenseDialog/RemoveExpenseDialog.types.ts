import type { ExpenseView } from '@/features/finance/expenses/api';

export interface RemoveExpenseDialogProps {
  expense: ExpenseView;
  /** The category key's shown name. */
  label: (key: string) => string;
  pending: boolean;
  failed: boolean;
  onConfirm: () => void;
  onClose: () => void;
}
