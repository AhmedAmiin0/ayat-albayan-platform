import type { ClockCycle } from '@ab/time';

export interface CheckFailedProps {
  error: unknown;
  refetch: () => unknown;
  onChangeSlot: () => void;
  viewer: { cycle: ClockCycle; tz: string };
}
