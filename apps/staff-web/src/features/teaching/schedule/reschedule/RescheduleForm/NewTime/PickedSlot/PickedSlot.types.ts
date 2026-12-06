import type { RescheduleScope } from '@ab/schedule';
import type { Clock } from '@ab/web-kit';

export interface PickedSlotProps {
  /** '' while no slot is picked. */
  startsAt: string;
  scope: RescheduleScope;
  /** The family's zone, where the series keeps its wall time. */
  tz: string;
  clock: Clock & { tz: string };
  days: readonly number[];
  onDays: (days: number[]) => void;
}
