import { usePermissions } from '@/features/people/auth';

export function useExpensesPage() {
  return { canWrite: usePermissions().can('expenses.write') };
}
