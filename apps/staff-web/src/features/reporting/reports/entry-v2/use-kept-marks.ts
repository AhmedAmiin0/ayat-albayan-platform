import { useReportPageLines, withKeptPageLines } from '@ab/client-core';
import { useReportWordMarks, withKeptMarks } from '@ab/client-core/mushaf';
import type { ReportContent, ReportView } from '@ab/shared';
import { call } from '@ab/web-kit';
import { webMushafFiles } from './mushaf-files.web.adapter';

/**
 * The marks the teacher saved in the room for this report's student: the shared Quran page's
 * words with their text (docs/73) and one line per book page (docs/74). Returns what an untouched
 * form shows and sends; once the teacher removed any, her choice stands.
 */
export function useKeptMarks(report: ReportView): (content: ReportContent) => ReportContent {
  const lesson = { call, lessonId: report.lesson_id, studentId: report.student_id };
  const words = useReportWordMarks({ ...lesson, files: webMushafFiles }).marks;
  const lines = useReportPageLines(lesson);
  return (content) => withKeptPageLines(withKeptMarks(content, words), lines);
}
