import { missingReportWords } from '@ab/client-core';
import type { LessonView } from '@ab/schedule';
import { t, type LessonStatusChip } from '@ab/web-kit';

/** What a lesson says to its teacher while one student's report is sent and another's is not. */
export const missingReport = missingReportWords(() => ({
  left: t.reports.group.left,
  write: t.reports.group.write,
  separator: t.common.listSeparator,
}));

/** The chip in place of the lesson's own status; null while nobody is singled out. */
export function missingReportChip(lesson: LessonView): LessonStatusChip | null {
  const label = missingReport.left(lesson);
  return label === null ? null : { tone: 'act', glyph: 'half', label };
}
