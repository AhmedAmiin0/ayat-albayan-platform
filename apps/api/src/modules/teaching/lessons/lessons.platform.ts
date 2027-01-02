import {
  lessonAcademyDefault,
  meetingModeOf,
  usesPlatform,
  type AcademyMeetingSwitches,
} from '@ab/schedule';
import type { LessonRow } from './store/lesson-row';

/** Without the academy switches (a caller that never read them), both count as off. */
const NO_ACADEMY: AcademyMeetingSwitches = {
  meeting_link_auto: false,
  trial_lessons_platform: false,
};

/** The teacher's own mode, else the academy default of this lesson's rule package. */
export function platformClassroom(row: LessonRow, academy = NO_ACADEMY): boolean {
  const pkg = row.rule?.package;
  return usesPlatform(meetingModeOf(row.teacher?.meeting_mode), lessonAcademyDefault(pkg, academy));
}
