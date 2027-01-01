import type { WeeklyDuration } from '@ab/money';
import type { PlanChoice } from '@/finance/pricing/selection';

export interface DurationPillsProps {
  title: string;
  plan: PlanChoice;
  /** null = not chosen: the last package had a length that is not sold. */
  value: `${WeeklyDuration}` | null;
  onChange: (duration: `${WeeklyDuration}`) => void;
}
