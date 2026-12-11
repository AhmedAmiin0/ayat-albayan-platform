import type { WeeklyDuration } from '@ab/money';
import type { PlanChoice } from '@/finance/pricing/selection';

export interface DurationPillsProps {
  title: string;
  plan: PlanChoice;
  value: `${WeeklyDuration}`;
  onChange: (duration: `${WeeklyDuration}`) => void;
}
