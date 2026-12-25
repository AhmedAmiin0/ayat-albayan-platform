import type { RescheduleFailure } from '@/teaching/reschedule/reschedule-errors';

export interface RefusalProps {
  failure: RescheduleFailure | null;
}
