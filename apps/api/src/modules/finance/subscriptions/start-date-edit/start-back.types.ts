/** A package start that moves back to its course's first lesson, local days YYYY-MM-DD. */
export interface StartsBack {
  /** starts_on as read: the RPC moves it only while it is still stored (compare-and-set). */
  from: string;
  to: string;
}

/** create_booking's / change_course's starts_back (migration 20261219000700). */
export interface StartsBackRow {
  subscription_id: string;
  from: string;
  to: string;
  /** The course zone: the day must not have passed there. */
  tz: string;
}

export interface StartsBackInput {
  subscriptionId: string;
  back: StartsBack;
  tz: string;
}

/** The committed move: the package's student (null: none to re-evaluate), and who booked. */
export interface StartBackDone {
  subscriptionId: string;
  studentId: string | null;
  actorId: string;
}
