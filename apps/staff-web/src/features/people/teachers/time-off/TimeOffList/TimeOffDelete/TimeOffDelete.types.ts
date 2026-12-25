import type { PendingDelete } from '@/features/people/teachers/time-off/TimeOffList/TimeOffList.types';

export interface TimeOffDeleteProps {
  teacherId: string;
  pending: PendingDelete;
  onClose: () => void;
}
