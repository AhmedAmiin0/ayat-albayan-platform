import type { ReportFormResponse } from '@ab/shared';
import { Button, StickyBar, t } from '@ab/web-kit';
import { FooterHead } from '@/features/reporting/reports/send/FooterHead';
import { SendButton } from '@/features/reporting/reports/send/SendButton';
import { SaveStatus } from '@/features/reporting/reports/history/ReportStatusLine';
import type { ReportEntryV2State } from './use-report-entry-v2';

export interface V2FooterProps {
  s: ReportEntryV2State;
  block: ReportFormResponse['submit_block'];
  tz: string;
}

export function V2Footer({ s, block, tz }: V2FooterProps) {
  const { report, mode } = s;
  const draft = report.status === 'draft';
  const hasActions = draft || !mode.locked;
  return (
    <footer className="grid gap-3 border-t border-rule pt-4">
      <FooterHead s={s} block={block} tz={tz} />
      {hasActions && (
        <StickyBar label={t.reports.sendBar}>
          <div className="flex flex-wrap items-center gap-3">
            {!mode.locked && (
              <SendButton label={draft ? t.reports.v2.send : t.reports.resubmit}
                pending={s.submit.isPending} disabled={block !== null} onClick={s.send} />
            )}
            {draft && (
              <Button type="button" variant="secondary" size="lg" onClick={s.saveNow}>
                {t.reports.v2.saveDraft}
              </Button>
            )}
            {draft && <SaveStatus state={s.saveState} tz={tz} />}
          </div>
          {!mode.locked && <p className="text-xs text-ink-3">{t.reports.v2.sendHint}</p>}
        </StickyBar>
      )}
    </footer>
  );
}
