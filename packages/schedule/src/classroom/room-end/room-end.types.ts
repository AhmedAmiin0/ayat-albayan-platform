/** What the reopen rule reads of a lesson. */
export interface ReopenLesson {
  ends_at: string;
  /** Neither cancelled nor moved to another row (not isClosedLesson). */
  held: boolean;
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
