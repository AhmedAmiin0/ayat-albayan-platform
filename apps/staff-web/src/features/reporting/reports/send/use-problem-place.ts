import { useStudentForm } from '@ab/client-core';
import type { ReportFormResponse } from '@ab/shared';
import type { SendProblemsProps } from './SendProblems';

interface Send {
  problem: string | null;
  submit: { error: unknown };
}

interface ProblemPlace {
  /** At the end of the form. */
  end: SendProblemsProps;
  /** In the bar with the send button. */
  bar: SendProblemsProps;
}

const NONE: SendProblemsProps = { problem: null, error: null, block: null };

/**
 * With several students the bar with the send button stays over the whole form, so the reason of a
 * refused send stands in it: at the form's end a press from the middle would seem to do nothing.
 */
export function useProblemPlace(
  s: Send,
  block: ReportFormResponse['submit_block'],
  hasBar: boolean,
): ProblemPlace {
  const { name } = useStudentForm();
  const all = { problem: s.problem, error: s.submit.error, block };
  return name !== null && hasBar ? { end: NONE, bar: all } : { end: all, bar: NONE };
}
