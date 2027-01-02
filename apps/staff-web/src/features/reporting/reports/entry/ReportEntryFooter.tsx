import type { ReportFormResponse } from '@ab/shared';
import { t } from '@ab/web-kit';
import { SaveStatus } from '@/features/reporting/reports/history/ReportStatusLine';
import { FooterHead } from '@/features/reporting/reports/send/FooterHead';
import { SendButton } from '@/features/reporting/reports/send/SendButton';
import { useFormFrame } from '@/features/reporting/reports/send/use-form-frame';
import { StudentBar } from '@/features/reporting/reports/send/StudentBar';
import { useProblemPlace } from '@/features/reporting/reports/send/use-problem-place';
import type { ReportEntryState } from './use-report-entry';

export interface ReportEntryFooterProps {
  s: ReportEntryState;
  block: ReportFormResponse['submit_block'];
  tz: string;
}

export function ReportEntryFooter({ s, block, tz }: ReportEntryFooterProps) {
  const { report, mode } = s;
  const { footer } = useFormFrame();
  const draft = report.status === 'draft';
  const hasActions = draft || !mode.locked;
  const problems = useProblemPlace(s, block, hasActions);
  const label = draft ? t.reports.submit : t.reports.resubmit;
  return (
    <footer className={footer}>
      <FooterHead s={s} problems={problems.end} tz={tz} />
      {hasActions && (
        <StudentBar
          problems={problems.bar}
          draft={draft && <SaveStatus state={s.saveState} tz={tz} />}
        >
          {!mode.locked && (
            <SendButton label={label} again={!draft} pending={s.submit.isPending}
              disabled={block !== null} onClick={s.send} />
          )}
        </StudentBar>
      )}
    </footer>
  );
}
