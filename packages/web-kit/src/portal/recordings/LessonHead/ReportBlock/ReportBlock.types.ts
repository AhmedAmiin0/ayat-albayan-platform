import type { OpenReport } from '@ab/web-kit/portal/report/ReportView';

export interface Props {
  reportId: string;
  onOpenReport: (report: OpenReport) => void;
}
