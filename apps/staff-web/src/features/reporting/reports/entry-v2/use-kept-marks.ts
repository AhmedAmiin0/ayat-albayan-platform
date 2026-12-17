import { useReportWordMarks } from '@ab/client-core/mushaf';
import type { ReportView, ReportWordMark } from '@ab/shared';
import { call } from '@ab/web-kit';
import { webMushafFiles } from './mushaf-files.web.adapter';

/**
 * The marks the teacher saved from the shared Quran page for this report's student (docs/73),
 * with each word's text; undefined while loading or when none could be read.
 */
export function useKeptMarks(report: ReportView): ReportWordMark[] | undefined {
  return useReportWordMarks({
    call,
    files: webMushafFiles,
    lessonId: report.lesson_id,
    studentId: report.student_id,
  }).marks;
}
