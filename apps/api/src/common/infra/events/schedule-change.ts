// A schedule change families and teachers hear about: a reschedule, cancel, pause or resume
// notifies both the teacher and the student. The lesson writers
// announce it through LessonEvents after their transaction commits; ScheduleNotices
// (modules/teaching/schedule-notices) listens, so neither side imports the other.

/** Who made the change (their profile): they get no push about it. null = a job. */
interface Actor {
  actorId: string | null;
  /** Only this side hears it; absent means both. */
  audience?: 'teacher' | 'family';
}
interface Moved {
  kind: 'lesson_rescheduled';
  lessonId: string;
  fromStartsAt: string;
  familyNotice?: boolean;
  /** Set for a stand-in, at any hour: the teacher who held the lesson until now. */
  standInFrom?: string;
}
/** «As usual»: a lesson inside days off stays with its teacher, who alone hears it. */
interface Kept {
  kind: 'lesson_kept';
  lessonId: string;
  timeOffId: string;
  /** One leave may ask twice about a lesson; each answer is news of its own. */
  answeredAt: string;
}
interface Pause {
  pauseId: string;
  studentId: string;
  /**
   * When the last day of a pause that goes on was moved: only whoever stands in for one of the
   * lessons hears that, and each move is news of its own.
   */
  endMovedAt?: string;
}

export type ScheduleChange =
  /**
   * The lesson now at the new time (a moved row's new lesson, or the same row retimed).
   * familyNotice: the family hears it by lesson_rescheduled, as FamilyMoveNotice chose before the
   * write (which then queued no booking confirmation); absent or false: the confirmation went.
   */
  | (Actor & Moved)
  | (Actor & { kind: 'lesson_cancelled'; lessonId: string })
  | (Actor & Kept)
  /** The student's lessons the pause took (cancelled, or left in a group). */
  | (Actor & Pause & { kind: 'course_paused'; lessonIds: readonly string[] })
  /** The lessons the student is back on; those booked anew are not named. */
  | (Actor & Pause & { kind: 'course_resumed'; lessonIds: readonly string[] });

/** What a leave made of a lesson (docs/81 §5.7): nobody may read «moved» in it. */
export type LeaveLessonChange = (Actor & Moved & { standInFrom: string }) | (Actor & Kept);

export type ScheduleChangeListener = (change: ScheduleChange) => Promise<void>;
