import type { ReportPageLine, ReportVerseMark, SavedPageMarks } from '@ab/shared';
import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
} from '@tanstack/react-query';
import type { Call } from '../../core/http';
import { pageLinesOf } from './page-lines';
import { verseMarksOf } from './verse-marks';
import { pageMarksKeys } from './page-marks.keys';
import { lessonPageMarksQuery, savePageMarks } from './page-marks.query-options';
import type { ReportPageLinesInput, SavePageMarksInput } from './page-marks.types';

/** The room's save-to-report button for book marks; the report form then reads them fresh. */
export function useSavePageMarks(
  call: Call,
): UseMutationResult<SavedPageMarks, Error, SavePageMarksInput> {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: SavePageMarksInput) => savePageMarks(call, input),
    onSuccess: () => client.invalidateQueries({ queryKey: pageMarksKeys.all }),
  });
}

/** This student's book page lines for the report form; undefined while loading or unread. */
export function useReportPageLines(input: ReportPageLinesInput): ReportPageLine[] | undefined {
  const list = useQuery(lessonPageMarksQuery(input.call, input.lessonId));
  const marks = list.data?.marks;
  return marks && pageLinesOf(marks, input.studentId);
}

/** This student's typed book word lines for the report form (docs/74 Phase 2). */
export function useReportVerseMarks(input: ReportPageLinesInput): ReportVerseMark[] | undefined {
  const list = useQuery(lessonPageMarksQuery(input.call, input.lessonId));
  const marks = list.data?.marks;
  return marks && verseMarksOf(marks, input.studentId);
}
