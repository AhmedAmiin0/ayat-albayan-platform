import { View } from 'react-native';
import { t, AppText, Button, type, useTheme, ErrorLine } from '@ab/mobile-kit';
import type { BookFailure } from '@/booking/shared/booking-errors';
import { ConflictNotice } from '@/booking/shared/ConflictNotice';
import type { StudentChoice, TrialDraft } from '@/booking/trial/lib/draft';
import { DuplicateNotice } from './DuplicateNotice';
import { packageDaysNote } from '@/booking/trial/lib/package-choice';

interface FailureNoticeProps {
  failure: BookFailure;
  busy: boolean;
  onSubmit: (choice?: StudentChoice) => void;
  onChangeSlot: () => void;
  onChangeInvoice: () => void;
  /** Other families' children join the child on file only: no «new student» while any is added. */
  grouped?: boolean;
}

/** What went wrong, with its way out: another slot or invoice, the child on file, or the message. */
export function FailureNotice({ failure, busy, onSubmit, grouped, ...go }: FailureNoticeProps) {
  if (failure.kind === 'conflict') {
    return <ConflictNotice lines={failure.lines} onChangeSlot={go.onChangeSlot} />;
  }
  // Another family's refused file is replaced beside its receipt in the group panel.
  if (failure.kind === 'error' || failure.kind === 'familyInvoice') {
    return <ErrorLine message={failure.text} />;
  }
  if (failure.kind === 'invoice') {
    return (
      <View style={{ gap: 6 }}>
        <ErrorLine message={failure.text} />
        <Button variant="secondary" label={t.booking.invoice.replace} onPress={go.onChangeInvoice} />
      </View>
    );
  }
  return (
    <DuplicateNotice
      candidates={failure.candidates}
      busy={busy}
      onUse={(existingId) => onSubmit({ existingId })}
      onNew={grouped === true ? null : () => onSubmit({ force: true })}
    />
  );
}

/** The package/days mismatch as a hamish line (double gold-soft rule), in act: the admin's to fix. */
export function PackageDaysNote({ pkg, days }: { pkg: TrialDraft['pkg']; days: number }) {
  const { color } = useTheme();
  const note = packageDaysNote(pkg, days);
  if (!note) return null;
  return (
    <View style={{ borderStartWidth: 3, borderStartColor: color.goldSoft, paddingStart: 10 }}>
      <AppText
        style={{
          fontFamily: type.ui[600],
          fontSize: type.size.xs,
          lineHeight: type.lineHeight(type.size.xs),
          color: color.act,
        }}
      >
        {note}
      </AppText>
    </View>
  );
}
