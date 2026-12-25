import type { PendingDelete } from '@/features/people/teachers/time-off/TimeOffList/TimeOffList.types';

export interface TimeOffDeleteProps {
  teacherId: string;
  /** The teacher's zone, whose days these are. */
  tz?: string | undefined;
  pending: PendingDelete;
  onClose: () => void;
}
