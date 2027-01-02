import type { ReportFormResponse } from '@ab/shared';
import { t } from '@ab/web-kit';
import { SaveStatus } from '@/features/reporting/reports/history/ReportStatusLine';
import { FooterHead } from '@/features/reporting/reports/send/FooterHead';
import { SendButton } from '@/features/reporting/reports/send/SendButton';
import { useFormFrame } from '@/features/reporting/reports/send/use-form-frame';
import { StudentBar } from '@/features/reporting/reports/send/StudentBar';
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
  const label = draft ? t.reports.submit : t.reports.resubmit;
  return (
    <footer className={footer}>
      <FooterHead s={s} block={block} tz={tz} />
      {(draft || !mode.locked) && (
        <StudentBar>
          <div className="flex flex-wrap items-center gap-3">
            {!mode.locked && (
              <SendButton label={label} again={!draft} pending={s.submit.isPending}
                disabled={block !== null} onClick={s.send} />
            )}
            {draft && <SaveStatus state={s.saveState} tz={tz} />}
          </div>
        </StudentBar>
      )}
    </footer>
  );
}
