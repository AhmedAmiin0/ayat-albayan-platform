export interface KeepInput {
  lessonId: string;
  timeOffId: string;
  /** auth.users id of whoever answered. */
  actorId: string;
}

export interface AwayTeacher {
  name: string;
  tz: string;
}
