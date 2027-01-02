import { FormAlert } from '@ab/web-kit';
import type { SendProblemsProps } from './SendProblems.types';
import { useSendProblems } from './use-send-problems';

/** What stops a send: the form's own check, the API, the lesson not started yet. */
export function SendProblems(props: SendProblemsProps) {
  const lines = useSendProblems(props);
  return lines.map((line) => <FormAlert key={line}>{line}</FormAlert>);
}
