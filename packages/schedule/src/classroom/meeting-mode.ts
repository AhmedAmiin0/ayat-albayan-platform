// Per-teacher meeting mode (teachers.meeting_mode, migration 490). null follows
// the academy default (settings.meeting_link_auto); a teacher's own mode always wins.

export const TEACHER_MEETING_MODES = ['static', 'platform'] as const;
/** 'static' = the fixed link (Meet, Zoom, …); 'platform' = our classroom. */
export type TeacherMeetingMode = (typeof TEACHER_MEETING_MODES)[number];

/** Whether a teacher's lessons are held in our classroom: the teacher's mode, else the academy switch. */
export const usesPlatform = (mode: TeacherMeetingMode | null, academyAuto: boolean): boolean =>
  mode === null ? academyAuto : mode === 'platform';

/** teachers.meeting_mode as read from the database (text + check): anything unknown follows the academy. */
export const meetingModeOf = (value: string | null | undefined): TeacherMeetingMode | null =>
  value === 'static' || value === 'platform' ? value : null;

/**
 * Held on Google Meet: not in our classroom and the lesson has its own non-blank link (the way-in
 * rule of the portal and the reminders); the room then offers no shared mushaf page (docs/73).
 */
export const heldOnMeet = (
  mode: TeacherMeetingMode | null,
  link: string | null,
  academyAuto: boolean,
): boolean => !usesPlatform(mode, academyAuto) && Boolean(link?.trim());

/**
 * The link a family gets for a lesson held elsewhere: a lone student's own (students
 * .meeting_link_override), else the lesson's. Trimmed; blank = none.
 */
export const familyLessonLink = (
  link: string | null,
  overrides: readonly (string | null | undefined)[],
): string | null => {
  const own = overrides.length === 1 ? overrides[0]?.trim() : '';
  return own || link?.trim() || null;
};
