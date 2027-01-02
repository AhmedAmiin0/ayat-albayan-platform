import { missingReportWords, reportStudentId, type SeatedLesson } from '@ab/client-core';
import type { Glyph, Tone } from '@ab/money';
import { t } from '@ab/mobile-kit';
import type { FormTarget } from './report-form-href';

/** What a lesson says to its teacher while one student's report is sent and another's is not. */
export const missingReport = missingReportWords(() => ({
  left: t.reports.group.left,
  write: t.reports.group.write,
  separator: t.common.listSeparator,
}));

interface LessonWord {
  label: string;
  tone: Tone;
  glyph: Glyph;
}

type NamedLesson = Parameters<typeof missingReport.left>[0];

/** The word in place of the lesson's own status; null while nobody is singled out. */
export function missingReportChip(lesson: NamedLesson): LessonWord | null {
  const label = missingReport.left(lesson);
  return label === null ? null : { label, tone: 'act', glyph: 'half' };
}

type TargetLesson = Pick<SeatedLesson<{ id: string }>, 'status' | 'students'> & { id: string };

/** Where the lesson's one report button goes: the student still missing, once one is sent. */
export const reportTarget = (lesson: TargetLesson): FormTarget => ({
  lessonId: lesson.id,
  studentId: reportStudentId(lesson),
});
