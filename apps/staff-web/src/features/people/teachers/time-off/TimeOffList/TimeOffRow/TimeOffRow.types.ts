import type { Clock } from '@ab/web-kit';
import type { TimeOff } from '@ab/shared';
import type { DayZones } from '@/features/people/teachers/time-off/time-off.types';
import type { PendingDelete } from '@/features/people/teachers/time-off/TimeOffList/TimeOffList.types';

export interface TimeOffRowProps {
  off: TimeOff;
  clock: Clock & DayZones;
  /** How many lessons in it wait for a decision of this person; 0 shows no way there. */
  toDecide: number;
  /** Absent while the leave part is off: an entry is then only added and deleted. */
  onEdit?: ((off: TimeOff) => void) | undefined;
  onDelete: (pending: PendingDelete) => void;
}
