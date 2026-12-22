import {
  useReportPageLines,
  useReportVerseMarks,
  withKeptPageLines,
  withKeptVerseMarks,
} from '@ab/client-core';
import { useReportWordMarks, withKeptMarks } from '@ab/client-core/mushaf';
import type { ReportContent, ReportView } from '@ab/shared';
import { call } from '@ab/web-kit';
import { webMushafFiles } from './mushaf-files.web.adapter';

/**
 * The marks the teacher saved in the room for this report's student: the shared Quran page's
 * words with their text (docs/73) and one line per book page (docs/74). Returns what an untouched
 * form shows and sends, typed book words included (docs/74 Phase 2); once the teacher removed
 * any, her choice stands.
 */
export function useKeptMarks(report: ReportView): (content: ReportContent) => ReportContent {
  const lesson = { call, lessonId: report.lesson_id, studentId: report.student_id };
  const words = useReportWordMarks({ ...lesson, files: webMushafFiles }).marks;
  const lines = useReportPageLines(lesson);
  const verses = useReportVerseMarks(lesson);
  return (content) =>
    withKeptVerseMarks(withKeptPageLines(withKeptMarks(content, words), lines), verses);
}
