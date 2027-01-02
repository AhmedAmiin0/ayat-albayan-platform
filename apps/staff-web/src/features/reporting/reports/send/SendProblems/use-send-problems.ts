import { t } from '@ab/web-kit';
import { useReportApi } from '@/features/reporting/reports/report-api';
import type { SendProblemsProps } from './SendProblems.types';

const wordsOf = (key: string): string =>
  (t.reports.error as Record<string, string>)[key] ?? t.common.error;

/** A lesson called off is both the refusal and the block: each reason is said once. */
export function useSendProblems({ problem, error, block }: SendProblemsProps): string[] {
  const { errorText } = useReportApi();
  const refused = error ? [errorText(error)] : [];
  const checks = [problem, block].map((key) => (key ? [wordsOf(key)] : []));
  const [check = [], lesson = []] = checks;
  return [...new Set([...check, ...refused, ...lesson])];
}
