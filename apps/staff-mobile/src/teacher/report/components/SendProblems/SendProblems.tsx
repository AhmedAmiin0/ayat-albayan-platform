import { ErrorLine } from '@ab/mobile-kit';
import { problemLines } from './send-problems.helpers';
import type { SendProblemsProps } from './SendProblems.types';

/** What stops the send: the form's own check, the API or no connection, the lesson's state. */
export function SendProblems(props: SendProblemsProps) {
  return problemLines(props).map((line) => <ErrorLine key={line} message={line} />);
}
