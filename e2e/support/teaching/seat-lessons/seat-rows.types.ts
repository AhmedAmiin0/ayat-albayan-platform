export interface SeatRuleInput {
  teacher: string;
  /** Local start in Asia/Riyadh. */
  time?: string;
  byday?: number[];
  startsOn?: string;
  endsOn?: string | null;
  payFixed?: number | null;
  payHead?: number | null;
}

export interface SeatRule {
  id: string;
  series: string;
}

export interface RuleLessonInput {
  rule: string | null;
  teacher: string;
  /** Milliseconds; the lesson lasts 45 minutes. */
  at: number;
  children: string[];
  status?: string;
}
