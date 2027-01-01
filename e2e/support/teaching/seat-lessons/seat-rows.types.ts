export interface SeatRuleInput {
  teacher: string;
  /** Local start in `tz`, Asia/Riyadh when left out. */
  time?: string;
  tz?: string;
  byday?: number[];
  startsOn?: string;
  endsOn?: string | null;
  payFixed?: number | null;
  payHead?: number | null;
  /** The group it belongs to; a new one when left out. */
  series?: string;
}

export interface SeatRule {
  id: string;
  series: string;
}
