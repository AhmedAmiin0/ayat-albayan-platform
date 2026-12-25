import { usePermissions } from '@/features/people/auth';

export function useTeacherEarningsPage() {
  return { canWrite: usePermissions().can('earnings.write') };
}
