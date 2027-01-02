import type { ReportFormResponse } from '@ab/shared';
import { Button, t } from '@ab/web-kit';
import { FooterHead } from '@/features/reporting/reports/send/FooterHead';
import { SendButton } from '@/features/reporting/reports/send/SendButton';
import { useFormFrame } from '@/features/reporting/reports/send/use-form-frame';
import { StudentBar } from '@/features/reporting/reports/send/StudentBar';
import { SaveStatus } from '@/features/reporting/reports/history/ReportStatusLine';
import type { ReportEntryV2State } from './use-report-entry-v2';

export interface V2FooterProps {
  s: ReportEntryV2State;
  block: ReportFormResponse['submit_block'];
  tz: string;
}

export function V2Footer({ s, block, tz }: V2FooterProps) {
  const { report, mode } = s;
  const { footer } = useFormFrame();
  const draft = report.status === 'draft';
  const hasActions = draft || !mode.locked;
  return (
    <footer className={footer}>
      <FooterHead s={s} block={block} tz={tz} />
      {hasActions && (
        <StudentBar hint={mode.locked ? undefined : t.reports.v2.sendHint}>
          <div className="flex flex-wrap items-center gap-3">
            {!mode.locked && (
              <SendButton label={draft ? t.reports.v2.send : t.reports.resubmit}
                again={!draft} pending={s.submit.isPending} disabled={block !== null}
                onClick={s.send} />
            )}
            {draft && (
              <Button type="button" variant="secondary" size="lg" onClick={s.saveNow}>
                {t.reports.v2.saveDraft}
              </Button>
            )}
            {draft && <SaveStatus state={s.saveState} tz={tz} />}
          </div>
        </StudentBar>
      )}
    </footer>
  );
}
