import type { useTeacherPick } from '@/features/sales/sales-money/subscribe/use-teacher-pick';

export interface SalesTeacherFieldProps {
  pick: ReturnType<typeof useTeacherPick>;
}
