import type { Clock } from '@ab/web-kit';
import type { MakeupCandidate } from '@/features/teaching/booking/draft/contract';

export interface MissedOptionProps {
  candidate: MakeupCandidate;
  picked: boolean;
  /** The viewer's clock and zone. */
  when: Clock & { tz: string };
  /** The family's zone. */
  tz: string;
  onPick: (c: MakeupCandidate) => void;
}
