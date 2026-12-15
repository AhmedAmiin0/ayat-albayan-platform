import { counted } from '@ab/core';
import { View } from 'react-native';
import { t, AppText, Button, type, useTheme } from '@ab/mobile-kit';
import { OutsideNote } from '@/booking/other-time';
import { SectionLabel } from '@/core/ui/surface/SectionLabel';
import type { BookFailure } from '@/booking/shared/booking-errors';
import { summary, type SummaryRow } from '@/booking/trial/lib/confirm-summary';
import { FailureNotice, PackageDaysNote } from './ConfirmNotices';
import { isOutside, type StudentChoice, type TrialDraft } from '@/booking/trial/lib/draft';
import { effectiveByday } from '@/booking/trial/lib/package-choice';
import { picksOf } from '@/booking/shared/picks';
import { PicksList } from '@/booking/shared/PicksList';
import { useClockCycle, useViewerTz } from '@/core/lib/clock';
import { GroupPanel, hasOtherFamilies, type GroupPanelProps } from '@/booking/group';

interface ConfirmStepProps {
  draft: TrialDraft;
  onSubmit: (choice?: StudentChoice) => void;
  busy: boolean;
  failure: BookFailure | null;
  onChangeSlot: () => void;
  /** Back to the invoice step for a refused or expired one. */
  onChangeInvoice: () => void;
  /** Other families' children, when the child on file is booked. */
  group: Pick<GroupPanelProps, 'choice' | 'requestId' | 'update' | 'clearFailure'>;
}

/** The label/value lines of a review, as the trial and the makeup both show them. */
export function SummaryList({ rows }: { rows: SummaryRow[] }) {
  const { color } = useTheme();
  const value = {
    fontFamily: type.ui[500],
    fontSize: type.size.body,
    lineHeight: type.lineHeight(type.size.body),
    color: color.ink,
  };
  return rows.map(([label, text]) => (
    <View key={label} style={{ gap: 2 }}>
      <SectionLabel>{label}</SectionLabel>
      <AppText style={value}>{text}</AppText>
    </View>
  ));
}

/** The WhatsApp confirmation shown is queued by the API. */
export function ConfirmStep({ draft, onSubmit, busy, failure, ...props }: ConfirmStepProps) {
  const cycle = useClockCycle();
  const tz = useViewerTz();
  const viewer = { tz, cycle };
  const { color } = useTheme();
  const days = effectiveByday(draft);
  const note = {
    fontFamily: type.ui[500],
    fontSize: type.size.sm,
    lineHeight: type.lineHeight(type.size.sm),
    color: color.ink2,
  };
  return (
    <View style={{ gap: 14 }}>
      <SummaryList rows={summary(draft, viewer)} />
      <OutsideNote outside={isOutside(draft)} />
      {draft.pkg === 'trial' ? (
        <AppText style={note}>{t.booking.trialFree}</AppText>
      ) : (
        <View style={{ gap: 6 }}>
          <PicksList picks={picksOf(draft)} tz={draft.tz} />
          <AppText style={note}>{counted(t.booking.perWeek, days.length)}</AppText>
          <PackageDaysNote pkg={draft.pkg} days={days.length} />
        </View>
      )}
      <AppText style={note}>{t.booking.confirmationNote}</AppText>
      <GroupPanel draft={draft} failure={failure} {...props.group} />
      {failure ? (
        <FailureNotice
          failure={failure}
          busy={busy}
          onSubmit={onSubmit}
          onChangeSlot={props.onChangeSlot}
          onChangeInvoice={props.onChangeInvoice}
          grouped={hasOtherFamilies(draft)}
        />
      ) : null}
      {failure?.kind === 'conflict' || failure?.kind === 'duplicate' ? null : (
        <Button
          label={busy ? t.booking.submitting : t.booking.submit}
          busy={busy}
          onPress={() => onSubmit()}
        />
      )}
    </View>
  );
}
