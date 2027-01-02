import type { ReportView } from '@ab/shared';
import { FooterAlerts } from '@/features/reporting/reports/entry/FooterAlerts';
import type { ReportMode } from './use-report-mode';
import type { SendProblemsProps } from './SendProblems';
import { SentPanel } from './SentPanel';

/** What both report footers read from their entry hook. */
interface SendState {
  report: ReportView;
  mode: ReportMode;
  submit: { isPending: boolean };
}

export interface FooterHeadProps {
  s: SendState;
  problems: SendProblemsProps;
  tz: string;
}

export function FooterHead({ s, problems, tz }: FooterHeadProps) {
  const { report, mode } = s;
  return (
    <>
      <FooterAlerts {...problems} report={report} tz={tz} />
      <SentPanel report={report} mode={mode.mode} onEdit={mode.startEdit} tz={tz}
        busy={s.submit.isPending} />
    </>
  );
}
