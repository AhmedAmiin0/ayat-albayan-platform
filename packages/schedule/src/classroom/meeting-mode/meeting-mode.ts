import type { AcademyMeetingSwitches } from './meeting-mode.types';

// Per-teacher meeting mode (teachers.meeting_mode, migration 490). null follows the academy
// default of the lesson (lessonAcademyDefault); a teacher's own mode always wins.

export const TEACHER_MEETING_MODES = ['static', 'platform'] as const;
/** 'static' = the fixed link (Meet, Zoom, …); 'platform' = our classroom. */
export type TeacherMeetingMode = (typeof TEACHER_MEETING_MODES)[number];

/** Whether a teacher's lessons are held in our classroom: the teacher's mode, else the academy switch. */
export const usesPlatform = (mode: TeacherMeetingMode | null, academyAuto: boolean): boolean =>
  mode === null ? academyAuto : mode === 'platform';

/** A trial lesson: its schedule rule's package is 'trial' (a moved trial keeps its rule). */
export const isTrialPackage = (pkg: string | null | undefined): boolean => pkg === 'trial';

/**
 * The academy default of one lesson, passed where usesPlatform and heldOnMeet take `academyAuto`:
 * settings.trial_lessons_platform for a trial, else settings.meeting_link_auto.
 */
export const lessonAcademyDefault = (
  pkg: string | null | undefined,
  switches: AcademyMeetingSwitches,
): boolean => (isTrialPackage(pkg) ? switches.trial_lessons_platform : switches.meeting_link_auto);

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
