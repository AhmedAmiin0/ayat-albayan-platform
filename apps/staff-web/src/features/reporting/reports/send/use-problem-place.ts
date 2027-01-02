import { reportErrorCode, useStudentForm } from '@ab/client-core';
import type { ReportFormResponse } from '@ab/shared';
import type { SendProblemsProps } from './SendProblems';

interface Send {
  problem: string | null;
  submit: { error: unknown };
  mode: { locked: boolean };
}

interface ProblemPlace {
  /** At the end of the form. */
  end: SendProblemsProps;
  /** In the bar with the send button. */
  bar: SendProblemsProps;
}

const NONE: SendProblemsProps = { problem: null, error: null, block: null };

/** The answer of a send was lost and the report was received all the same: nothing went wrong. */
const isMended = ({ submit, mode }: Send): boolean =>
  mode.locked && reportErrorCode(submit.error) === null;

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
  if (name === null) return { end: all, bar: NONE };
  const said = isMended(s) ? { ...all, error: null } : all;
  return hasBar ? { end: NONE, bar: said } : { end: said, bar: NONE };
}
