import { t } from '@ab/mobile-kit';
import { reportErrorText } from '@/teacher/report/hooks/api';

const ERRORS: Record<string, string> = t.reports.error;

const known = (key: string | null) => (key ? (ERRORS[key] ?? t.common.error) : null);
const isLine = (line: string | null): line is string => line !== null;

/** The form problem, then the failed send, then the reason sending is blocked. */
export function footerErrors(
  problem: string | null,
  sendError: unknown,
  block: string | null,
): string[] {
  const failed = sendError ? reportErrorText(sendError) : null;
  return [known(problem), failed, known(block)].filter(isLine);
}
