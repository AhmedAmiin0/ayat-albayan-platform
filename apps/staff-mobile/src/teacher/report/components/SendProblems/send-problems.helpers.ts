import { t } from '@ab/mobile-kit';
import { reportErrorText } from '@/teacher/report/hooks/api';
import type { SendProblemsProps } from './SendProblems.types';

const wordsOf = (key: string): string =>
  (t.reports.error as Record<string, string>)[key] ?? t.common.error;
const check = (key: string | null): string[] => (key ? [wordsOf(key)] : []);

/** Over a newer report the answer of the last send says nothing useful any more. */
const sendLine = ({ error, held }: SendProblemsProps): string[] => {
  if (held?.overtaken) return [t.reports.overtaken];
  return error ? [reportErrorText(error)] : [];
};

/** A lesson called off is both the refusal and the block: each reason is said once. */
export function problemLines(props: SendProblemsProps): string[] {
  const { problem, block, held } = props;
  const refused = held?.late ? [t.reports.editLate] : sendLine(props);
  return [...new Set([...check(problem), ...refused, ...check(block)])];
}
