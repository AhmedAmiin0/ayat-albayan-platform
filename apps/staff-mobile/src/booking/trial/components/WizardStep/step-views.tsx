import { normalizePhone } from '@ab/core';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { ConfirmStep } from '@/booking/trial/components/ConfirmStep';
import { ContactStep } from '@/booking/trial/components/ContactStep';
import { KindPills } from '@/booking/trial/components/KindPills';
import { PackageStep } from '@/booking/trial/components/PackageStep';
import { SlotStep } from '@/booking/trial/components/SlotStep';
import { TeacherStep } from '@/booking/trial/components/TeacherStep';
import type { BookingTeacherOption } from '@ab/schedule';
import { InvoiceStep } from '@/booking/invoice/InvoiceStep';
import { kindPatch } from '@/booking/trial/lib/package-choice';
import { NO_PICKS } from '@/booking/shared/picks';
import type { Step } from '@/booking/trial/lib/steps';
import { PackageTimes } from './PackageTimes';
import type { StepArgs } from './WizardStep.types';

/** Duration is asked on the contact step unless a package step follows. */
function contactView({ sales, draft, patch, steps, go, next }: StepArgs) {
  return (
    <View style={{ gap: 16 }}>
      {sales ? null : <KindPills value={draft.kind} onChange={(kind) => patch(kindPatch(kind))} />}
      <ContactStep
        value={draft}
        withDuration={!steps.includes('package')}
        onChange={(p) => patch(p.durationMin ? { ...p, ...NO_PICKS } : p)}
        onNext={() => go(next)}
      />
    </View>
  );
}

function slotView({ draft, patch, go, next }: StepArgs, teacher: BookingTeacherOption) {
  const slot = { teacherId: teacher.id, tz: draft.tz, durationMin: draft.durationMin };
  const onNext = () => go(next);
  if (draft.kind === 'package') return <PackageTimes {...{ slot, draft, patch, onNext }} />;
  const onPick = (startsAt: string, outsideHours = false) => {
    patch({ startsAt, outsideHours });
    onNext();
  };
  return <SlotStep {...slot} onPick={onPick} onPickOther={onPick} />;
}

function invoiceView({ draft, patch, go, next, requestId }: StepArgs) {
  const phone = normalizePhone(draft.phone);
  return (
    <InvoiceStep
      requestId={requestId}
      chatPhone={phone.ok ? phone.e164 : null}
      value={draft.invoice}
      onChange={(invoice) => patch({ invoice })}
      onNext={() => go(next)}
    />
  );
}

function confirmView({ draft, patch, go, booking }: StepArgs) {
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
    />
  );
}

/** A new package or length clears the picks: the slots depend on them. */
export const stepViews: Record<Step, (a: StepArgs) => ReactNode> = {
  contact: contactView,
  teacher: ({ draft, patch, go, next }) => (
    <TeacherStep
      program={draft.program}
      gender={draft.gender}
      onFilter={patch}
      onPick={(teacher) => {
        patch({ teacher, ...NO_PICKS });
        go(next);
      }}
    />
  ),
  package: ({ draft, patch, go, next }) => (
    <PackageStep
      value={draft}
      onChange={(p) => patch({ ...p, ...NO_PICKS })}
      onNext={() => go(next)}
    />
  ),
  slot: (a) => (a.draft.teacher ? slotView(a, a.draft.teacher) : confirmView(a)),
  invoice: invoiceView,
  confirm: confirmView,
};
