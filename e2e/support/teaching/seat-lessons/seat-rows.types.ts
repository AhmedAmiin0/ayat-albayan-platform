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
