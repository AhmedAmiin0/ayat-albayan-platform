export interface DayTime {
  /** Days from today in `tz`. */
  day: number;
  /** Local wall clock, `HH:MM`. */
  time: string;
  tz?: string;
}

export interface TeacherRow {
  rate30?: number | null;
  rate45?: number | null;
  rate60?: number | null;
}

export interface ChildRow {
  teacher?: string | null;
  status?: string;
  tz?: string;
}

export interface RuleRow {
  teacher: string;
  package?: string | null;
  /** A lesson start: the rule is for its weekday and clock time alone, else daily at 17:00. */
  weeklyAt?: string;
}

export interface LessonRow {
  teacher: string;
  /** Start of the lesson, as `moment` or `dayAt` answer it. */
  at: string;
  minutes?: number;
  status?: string;
  rule?: string | null;
  children?: string[];
  instant?: boolean;
  makeupOf?: { lesson: string; child: string } | null;
}

export interface PackageRow {
  child: string;
  /** First day of the package, days from today in Riyadh. */
  startsIn: number;
  total: number;
  usedBefore?: number;
  status?: string;
  cancelKind?: 'unused' | 'stopped' | null;
  usedAtStop?: number | null;
}
