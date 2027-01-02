/** An open lesson that counts on the student's package. */
export interface BookedLesson {
  id: string;
  starts_at: string;
}

/** A package and how many lessons it can still pay for. */
export interface PackageLeft {
  id: string;
  left: number;
}

export interface CountFacts {
  /** The student's packages in the order they pay (v_subscription_balance). */
  packages: readonly PackageLeft[];
  id: string;
  /** The open lessons ahead that count on a package. */
  ahead: number;
}

/** The first day a package of the student counts from, and the student's zone. */
export interface CountsFrom {
  day: string;
  tz: string;
}
