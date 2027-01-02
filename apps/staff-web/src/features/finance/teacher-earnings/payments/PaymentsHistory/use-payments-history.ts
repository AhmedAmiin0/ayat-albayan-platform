import type { Scope } from '@/features/finance/teacher-earnings/api';
import { usePermissions } from '@/features/people/auth';

export function usePaymentsHistory(scope: Scope) {
  const { can } = usePermissions();
  return { canVoid: scope.kind === 'admin' && can('earnings.write') };
}
