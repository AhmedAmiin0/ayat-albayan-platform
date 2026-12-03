import { useClock } from '@ab/web-kit';
import { fullTime } from '@/features/messaging/inbox';

export function useCheckedAt(at: string): string {
  const clock = useClock();
  return fullTime(at, clock);
}
