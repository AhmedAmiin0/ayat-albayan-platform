/** A family request with the instants its cards show. */
export interface RequestTimes {
  id: string;
  lessonId: string;
  proposedStartsAt: string;
  lessonStartsAt: string;
  /** The moved lesson's start once accepted; null before. */
  movedStartsAt: string | null;
}
