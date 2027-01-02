import { missingReportWords } from '@ab/client-core';
import type { LessonView } from '@ab/schedule';
import { t, type LessonStatusChip } from '@ab/web-kit';

/** What a lesson says to its teacher while one student's report is sent and another's is not. */
export const missingReport = missingReportWords(() => ({
  ...t.reports.group,
  separator: t.common.listSeparator,
}));

const chip = (label: string | null): LessonStatusChip | null =>
  label === null ? null : { tone: 'act', glyph: 'half', label };

/** In place of «write» or «continue»; null while nobody is singled out. */
export const missingReportChip = (lesson: LessonView) => chip(missingReport.left(lesson));

/** In place of the lesson's status in her schedule, which says «held» with reports missing. */
export const heldReportChip = (now: Date) => (lesson: LessonView) =>
  chip(missingReport.held(lesson, now));
