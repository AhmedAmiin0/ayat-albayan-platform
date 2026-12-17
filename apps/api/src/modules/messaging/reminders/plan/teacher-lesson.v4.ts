import type { OutboundTemplate } from '@ab/shared';
import { ar } from '@/common/infra/i18n/server-text';
import type { TeacherLessonTokens } from '@/modules/teaching/lesson-links';
import { lessonValues, oneLine, type TeacherLessonInput } from './teacher-lesson.crm';

// The Meet button replaces v3's join button; our classroom is named in {{6}} only on a platform
// lesson (docs/71 Part 0).

interface TeacherLessonV4Input extends TeacherLessonInput {
  /** Our classroom page: only a platform lesson's (null: {{6}} names the Meet button). */
  classroom: string | null;
  /** The lesson's usable stored link, which GET /meet/<token> opens; null: no v4. */
  stored: string | null;
  /** The two button suffixes: the /meet token and the lesson id (its report page). */
  links: TeacherLessonTokens;
}

const meetingPlace = (classroom: string | null): string =>
  classroom
    ? ar.templates.teacherMeetClassroom.replace('{room}', () => oneLine(classroom))
    : ar.templates.teacherMeetOnly;

/**
 * {{1}}…{{5}} as v3, {{6}} the meeting place; buttons [meet token, lesson id]. null when a value
 * or the stored link is missing: the caller keeps teacher_lesson_v3.
 */
export function teacherLessonV4(input: TeacherLessonV4Input): OutboundTemplate | null {
  const v = lessonValues(input);
  if (!v || !input.stored) return null;
  return {
    key: 'teacher_lesson_v4',
    params: {
      '1': oneLine(v.teacher),
      '2': oneLine(v.names),
      '3': v.codes,
      '4': v.when,
      '5': v.duration,
      '6': meetingPlace(input.classroom),
      buttons: [input.links.meet, input.links.report.suffix],
    },
  };
}
