import type { OutboundTemplate } from '@ab/shared';
import { ar } from '@/common/infra/i18n/server-text';
import type { TeacherLessonTokens } from '@/modules/teaching/lesson-links';
import { lessonValues, oneLine, type TeacherLessonInput } from './teacher-lesson.crm';

// The Meet button replaces v3's join button (docs/71 Part 0). Only a static lesson has a stored
// link for it: a platform lesson keeps v3, whose room is our classroom alone.

interface TeacherLessonV4Input extends TeacherLessonInput {
  /** The static lesson's usable stored link, which GET /meet/<token> opens; null: no v4. */
  stored: string | null;
  /** The two button suffixes: the /meet token and the lesson id (its report page). */
  links: TeacherLessonTokens;
}

/**
 * {{1}}…{{5}} as v3, {{6}} points at the Meet button; buttons [meet token, lesson id]. null when a
 * value or the stored link is missing: the caller keeps teacher_lesson_v3.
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
      '6': ar.templates.teacherMeetOnly,
      buttons: [input.links.meet, input.links.report.suffix],
    },
  };
}
