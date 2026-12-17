/** A family request with the instants its cards show. */
export interface RequestTimes {
  id: string;
  lessonId: string;
  proposedStartsAt: string;
  lessonStartsAt: string;
  /** The moved lesson's start once accepted; null before. */
  movedStartsAt: string | null;
}

/** Who a request concerns: the asking login's students on the lesson, the names, the teacher. */
export interface RequestAudience {
  /** The lesson's students whose own or guardian login asked; empty when none is known. */
  askerStudentIds: string[];
  studentNames: string[];
  teacher: { profileId: string | null; tz: string };
}

export type RescheduleRequest = RequestTimes & RequestAudience;
