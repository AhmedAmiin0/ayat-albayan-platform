/** What the end and reopen rules read of a lesson. */
export interface ReopenLesson {
  status: string;
  starts_at: string;
  ends_at: string;
}

/** The end for everyone at `now`: open, and the instant it opens (or opened). */
export interface EndWindow {
  open: boolean;
  opens_at: string;
}

/** `beforeMin`: settings.end_for_all_before_min. */
export interface EndAt {
  now: Date;
  beforeMin: number;
}
