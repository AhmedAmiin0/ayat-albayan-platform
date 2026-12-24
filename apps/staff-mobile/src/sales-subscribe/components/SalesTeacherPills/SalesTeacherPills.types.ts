import type { useTeacherPick } from '@/sales-subscribe/hooks/use-teacher-pick';

export interface SalesTeacherPillsProps {
  /** No child picked yet: nothing to assign. */
  hidden: boolean;
  /** teacherId '' = no teacher (the chat stays closed). */
  pick: ReturnType<typeof useTeacherPick>;
}
