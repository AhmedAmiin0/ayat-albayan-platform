import { useQuery } from '@tanstack/react-query';
import { reportLines, reportPageByIdQuery } from '@ab/web-kit/report';
import type { Props } from './ReportSummary.types';

/** How many report lines the lesson page shows before the full report link. */
const SUMMARY_LINES = 5;

/** The report's first filled lines; null until the page is in or when it cannot be read. */
export function useReportSummary({ reportId }: Props) {
  const page = useQuery(reportPageByIdQuery(reportId));
  const lines = page.data
    ? reportLines(page.data.report)
        .filter((l) => l.value)
        .slice(0, SUMMARY_LINES)
    : null;
  return { lines };
}
