import type { SavedWordMarks } from '@ab/shared/mushaf';
import {
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
  type UseMutationResult,
} from '@tanstack/react-query';
import type { Call } from '../../../../core/http';
import { mushafPageQuery } from '../pages';
import { marksOfStudent, pagesOfMarks, withText } from './report-marks';
import { wordMarksKeys } from './word-marks.keys';
import { lessonWordMarksQuery, saveWordMarks } from './word-marks.query-options';
import type { ReportMarks, ReportMarksInput, SaveWordMarksInput } from './word-marks.types';

/** The room's save-to-report button: saves one batch, then the report form reads it fresh. */
export function useSaveWordMarks(
  call: Call,
): UseMutationResult<SavedWordMarks, Error, SaveWordMarksInput> {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: SaveWordMarksInput) => saveWordMarks(call, input),
    onSuccess: () => client.invalidateQueries({ queryKey: wordMarksKeys.all }),
  });
}

/** This student's stored marks of the lesson with each word's text, for the report form. */
export function useReportWordMarks(input: ReportMarksInput): ReportMarks {
  const list = useQuery(lessonWordMarksQuery(input.call, input.lessonId));
  const mine = marksOfStudent(list.data?.marks ?? [], input.studentId);
  const pages = useQueries({
    queries: pagesOfMarks(mine).map((page) => mushafPageQuery(input.files, page)),
  });
  const loaded = pages.flatMap((p) => (p.data ? [p.data] : []));
  const ready = list.isSuccess && pages.every((p) => !p.isPending);
  return { marks: ready ? withText(mine, loaded) : undefined, failed: list.isError };
}
