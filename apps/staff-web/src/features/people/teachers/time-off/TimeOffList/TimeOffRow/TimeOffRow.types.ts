import type { Clock } from '@ab/web-kit';
import type { TimeOff } from '@ab/shared';
import type { PendingDelete } from '@/features/people/teachers/time-off/TimeOffList/TimeOffList.types';

export interface TimeOffRowProps {
  off: TimeOff;
  clock: Clock;
  onDelete: (pending: PendingDelete) => void;
}
