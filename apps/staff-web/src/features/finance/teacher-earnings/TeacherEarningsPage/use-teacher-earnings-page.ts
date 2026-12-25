import { useQuery } from '@tanstack/react-query';
import { balanceQuery, type Scope } from '@/features/finance/teacher-earnings/api';
import { usePermissions } from '@/features/people/auth';

export function useTeacherEarningsPage(scope: Scope) {
  const canWrite = usePermissions().can('earnings.write');
  const { data, isError } = useQuery(balanceQuery(scope));
  return { canWrite, data, isError };
}
