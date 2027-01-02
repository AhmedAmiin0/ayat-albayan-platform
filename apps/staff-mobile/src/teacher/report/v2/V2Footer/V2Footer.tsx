import type { ReportFormResponse } from '@ab/shared';
import { View } from 'react-native';
import { t, Button } from '@ab/mobile-kit';
import { useClockCycle } from '@/core/lib/clock';
import { ButtonRow } from '@/core/ui/actions';
import { Note } from '@/more';
import { SentNote, saveLine } from '@/teacher/report/components/ReportFooter';
import { SendButton } from '@/teacher/report/components/SendButton';
import { FooterHead } from '@/teacher/report/components/FooterHead';
import { useSendWords } from '@/teacher/report/components/use-send-words';
import type { V2EntryState } from '@/teacher/report/v2/hooks/use-v2-entry';

/** Send and draft as one ButtonRow, send first (docs/07 §6), stacked when labels do not fit. */
export function V2Footer({
  s,
  block,
  tz,
}: {
  s: V2EntryState;
  block: ReportFormResponse['submit_block'];
  tz: string;
}) {
  const cycle = useClockCycle();
  const v2 = t.reports.v2;
  const { report } = s;
  const sent = report.status === 'submitted';
  const draft = s.mode.mode === 'draft';
  const saved = report.status === 'draft' ? saveLine(s.saveState, tz, cycle) : null;
  const plain = sent ? t.reports.resubmit : v2.send;
  const label = useSendWords({ label: plain, again: sent });
  return (
    <View style={{ gap: 8 }}>
      <FooterHead s={s} block={block} tz={tz}>
        {sent ? <SentNote report={report} tz={tz} /> : null}
      </FooterHead>
      {s.locked ? null : (
        <>
          <ButtonRow testID="report-footer-actions">
            <SendButton
              label={label}
              pending={s.submit.isPending}
              disabled={block !== null}
              onPress={s.send}
            />
            {draft ? (
              <Button
                variant="secondary"
                label={v2.saveDraft}
                busy={s.saveState.kind === 'saving'}
                onPress={s.saveDraft}
              />
            ) : null}
          </ButtonRow>
          <Note>{v2.sendHint}</Note>
        </>
      )}
      {saved ? <Note>{saved}</Note> : null}
    </View>
  );
}
