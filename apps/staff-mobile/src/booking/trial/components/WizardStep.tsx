import { useServerNow } from '@ab/client-core';
import { normalizePhone } from '@ab/core';
import { packagePerWeek } from '@ab/money';
import { wallParts } from '@ab/schedule';
import { View } from 'react-native';
import type { BookFailure } from '@/booking/shared/booking-errors';
import { useBookingMode } from '@/booking/shared/booking-mode';
import { ConfirmStep } from './ConfirmStep';
import { ContactStep } from './ContactStep';
import type { StudentChoice, TrialDraft } from '@/booking/trial/lib/draft';
import { InvoiceStep } from '@/booking/invoice/InvoiceStep';
import { KindPills } from './KindPills';
import { kindPatch } from '@/booking/trial/lib/package-choice';
import { PackageStep } from './PackageStep';
import { fromPicks, NO_PICKS, picksOf } from '@/booking/shared/picks';
import { SlotStep, type SlotStepProps } from './SlotStep';
import { CourseDaysStep } from '@/booking/course-days';
import type { Step } from '@/booking/trial/lib/steps';
import { studentsOf } from '@/booking/trial/lib/draft-students';
import { TeacherStep } from './TeacherStep';
import type { DraftUpdate } from '@/booking/group';

export type { Step } from '@/booking/trial/lib/steps';

interface WizardStepProps {
  step: Step;
  /** Next or a pick moves to the one after step. */
  steps: readonly Step[];
  draft: TrialDraft;
  patch: (p: Partial<TrialDraft>) => void;
  /** A change from the latest draft, for what ends after other renders (an upload). */
  update: DraftUpdate;
  go: (next: Step) => void;
  /** The wizard's request id: the invoice uploads under it, and the booking sends it. */
  requestId: string;
  booking: {
    busy: boolean;
    failure: BookFailure | null;
    submit: (choice?: StudentChoice) => void;
    /** The answer to duplicate_student so far: a child on file can share the lesson. */
    choice: StudentChoice;
    /** Clears a failed attempt (a clash may go away with other days). */
    reset: () => void;
  };
}

/** The wizard's current step. A new package or length clears the picks (the slots depend on it). */
export function WizardStep(props: WizardStepProps) {
  const { step, steps, draft, patch, go, requestId, booking } = props;
  const next = steps[steps.indexOf(step) + 1] ?? 'confirm';
  const onNext = () => go(next);
  // A salesperson registers a trial only: no booking type to pick.
  const sales = useBookingMode() === 'sales';
  if (step === 'contact') {
    // Duration is asked here unless a package step follows.
    return (
      <View style={{ gap: 16 }}>
        {sales ? null : (
          <KindPills value={draft.kind} onChange={(kind) => patch(kindPatch(kind))} />
        )}
        <ContactStep
          value={draft}
          withDuration={!steps.includes('package')}
          onChange={(p) => patch(p.durationMin ? { ...p, ...NO_PICKS } : p)}
          onNext={onNext}
        />
      </View>
    );
  }
  if (step === 'teacher') {
    return (
      <TeacherStep
        program={draft.program}
        gender={draft.gender}
        students={studentsOf(draft, booking.choice)}
        onFilter={patch}
        onPick={(teacher) => {
          patch({ teacher, ...NO_PICKS });
          go(next);
        }}
      />
    );
  }
  if (step === 'package') {
    return (
      <PackageStep value={draft} onChange={(p) => patch({ ...p, ...NO_PICKS })} onNext={onNext} />
    );
  }
  if (step === 'slot' && draft.teacher) {
    const slot = { teacherId: draft.teacher.id, tz: draft.tz, durationMin: draft.durationMin };
    const times = { slot, draft, patch, onNext };
    if (draft.kind === 'package') return <PackageTimes {...times} />;
    const onPick = (startsAt: string, outsideHours = false) => {
      patch({ startsAt, outsideHours });
      onNext();
    };
    return <SlotStep {...slot} onPick={onPick} onPickOther={onPick} />;
  }
  if (step === 'invoice') {
    const phone = normalizePhone(draft.phone);
    return (
      <InvoiceStep
        requestId={requestId}
        chatPhone={phone.ok ? phone.e164 : null}
        value={draft.invoice}
        onChange={(invoice) => patch({ invoice })}
        onNext={onNext}
      />
    );
  }
  return (
    <ConfirmStep
      draft={draft}
      busy={booking.busy}
      failure={booking.failure}
      onSubmit={booking.submit}
      onChangeSlot={() => {
        patch({ ...NO_PICKS, outsideHours: false });
        go('slot');
      }}
      onChangeInvoice={() => go('invoice')}
      group={{
        choice: booking.choice,
        requestId,
        update: props.update,
        clearFailure: booking.reset,
      }}
    />
  );
}

interface PackageTimesProps {
  slot: Pick<SlotStepProps, 'teacherId' | 'tz' | 'durationMin'>;
  draft: TrialDraft;
  patch: (p: Partial<TrialDraft>) => void;
  onNext: () => void;
}

/** A package: its days a week and times from the server's today in the family's zone (docs/75). */
function PackageTimes({ slot, draft, patch, onNext }: PackageTimesProps) {
  const now = useServerNow().toISOString();
  const onChange = (picks: string[]) => patch(fromPicks(picks));
  const lessonsTotal = draft.pkg === 'trial' ? 1 : Number(draft.pkg);
  const course = { most: packagePerWeek(draft.pkg), lessonsTotal };
  const step = { ...slot, ...course, opens: wallParts(now, draft.tz).date, onChange, onNext };
  return <CourseDaysStep {...step} blockBusy={false} picks={picksOf(draft)} />;
}
