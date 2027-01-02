import type { ReportView } from '@ab/shared';
import { SendProblems, type SendProblemsProps } from '@/features/reporting/reports/send/SendProblems';
import { SubmittedNote } from '@/features/reporting/reports/history/ReportStatusLine';

export interface FooterAlertsProps extends SendProblemsProps {
  report: ReportView;
  tz: string;
}

/** What stops a send, then the sent state. */
export function FooterAlerts({ report, tz, ...problems }: FooterAlertsProps) {
  return (
    <>
      <SendProblems {...problems} />
      <SubmittedNote report={report} tz={tz} />
    </>
  );
}
