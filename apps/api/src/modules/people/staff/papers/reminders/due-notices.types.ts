import type { PaperKindRule } from '@ab/shared';
import type { StaffEndingRow } from '@/modules/people/staff/papers/store';

export interface DueInput {
  people: readonly StaffEndingRow[];
  kinds: readonly PaperKindRule[];
  /** The logins that hold `staff.papers`. */
  holders: readonly string[];
}

/** How many papers and contracts of anybody end on one day and are due by one reminder day. */
export interface EndingTogether {
  lastDay: string;
  days: number;
  count: number;
}
