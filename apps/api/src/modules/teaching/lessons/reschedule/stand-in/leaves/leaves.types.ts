export interface KeepInput {
  lessonId: string;
  timeOffId: string;
  /** The hour the sender saw; an older app names none. */
  expectedStartsAt?: string;
  /** auth.users id of whoever answered. */
  actorId: string;
}

export interface AwayTeacher {
  name: string;
  tz: string;
}
