/** A lesson's new time as picked: a local day and a wall clock in the viewer's zone. */
export interface MoveValue {
  /** "YYYY-MM-DD", '' until picked. */
  date: string;
  /** "HH:MM" (24 h), '' until picked. */
  time: string;
}

/** The move form's state: the lesson and its start, the picked value in `tz`, the typed reason. */
export interface MoveForm {
  lessonId: string;
  /** The start the lesson has now (a stored instant). */
  from: string;
  value: MoveValue;
  tz: string;
  reason: string;
}
