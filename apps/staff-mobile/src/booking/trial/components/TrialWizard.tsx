import { teacherName } from '@ab/schedule';
import { backWithin } from '@/core/nav/back-within';
import { useState } from 'react';
import { t, BackButton, ScreenHeader, locale, KeyboardScroll } from '@ab/mobile-kit';
import { useClockCycle, useViewerTz } from '@/core/lib/clock';
import { requestId as newRequestId } from '@/core/lib/http/request-id';
import { useTreeBase } from '@/core/nav/tree-base';
import { BookedPanel } from '@/booking/shared/BookedPanel';
import { bookFailure } from '@/booking/shared/booking-errors';
import { draftFromLead, type BookingLead, type StudentChoice, type TrialDraft } from '@/booking/trial/lib/draft';
import { subscriptionHref } from '@/booking/trial/lib/package-choice';
import { stepsFor, type Step } from '@/booking/trial/lib/steps';
import { useBookingMode } from '@/booking/shared/booking-mode';
import { useBookTrial } from '@/booking/trial/lib/use-book-trial';
import { familyInvoiceMissing, type DraftUpdate } from '@/booking/group';
import { WizardStep } from './WizardStep';

const stepNames = (): Record<Step, string> => ({
  contact: t.booking.steps.students,
  teacher: t.booking.steps.teacher,
  package: t.booking.steps.package,
  slot: t.booking.steps.slot,
  invoice: t.booking.invoice.label,
  confirm: t.booking.steps.review,
});

interface TrialWizardProps {
  lead: BookingLead;
  /** Starts as a package (a paid size), then its subscription. */
  subscribe?: boolean;
}

/** R-MOB-02, R-LEAD-06: a package asks size and invoice, a trial neither; then R-SUB-01. */
export function TrialWizard({ lead, subscribe = false }: TrialWizardProps) {
  const cycle = useClockCycle();
  const tz = useViewerTz();
  const [draft, setDraft] = useState(() => draftFromLead(lead, subscribe ? '8' : 'trial'));
  // One per wizard, made now: the invoice uploads under it and the booking replays by it (rule 8).
  const [requestId] = useState(newRequestId);
  const steps = stepsFor(draft.kind);
  const [step, setStep] = useState<Step>('contact');
  // The answer to a duplicate_student 409 sticks, so a retry after a dropped reply sends it again.
  const [choice, setChoice] = useState<StudentChoice>(null);
  const book = useBookTrial(requestId);
  // The sales tree has no lead screen: a wizard opened without history falls back to its chats.
  const base = useTreeBase();
  // A salesperson's registration from the chat is always a trial.
  const title = useBookingMode() === 'sales' ? t.inbox.registerNew : draft.kind === 'trial' ? t.booking.trialTitle : t.subscriptions.new;
  const update: DraftUpdate = (change) => setDraft((d) => ({ ...d, ...change(d) }));
  const patch = (p: Partial<TrialDraft>) => update(() => p);
  const at = steps.indexOf(step);
  const leave = () => backWithin(base ? `${base}/inbox` : `/inbox/${lead.id}`);
  const go = (next: Step) => {
    book.reset();
    setStep(next);
  };
  const back = () => (book.isSuccess || at === 0 ? leave() : go(steps[at - 1] ?? 'contact'));
  const submit = (c?: StudentChoice) => {
    const next = c ?? choice;
    setChoice(next);
    // The group panel says which family still owes its invoice (R-PAY-03).
    if (familyInvoiceMissing(draft, next)) return;
    book.mutate({ draft, choice: next });
  };
  const position = t.booking.stepOf
    .replace('{n}', String(at + 1))
    .replace('{total}', String(steps.length));

  return (
    <>
      <ScreenHeader
        title={title}
        subtitle={book.isSuccess ? undefined : `${position} · ${stepNames()[step]}`}
        leading={<BackButton busy={book.isPending} onPress={back} />}
      />
      <KeyboardScroll
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 32 }}
      >
        {book.isSuccess ? (
          <BookedPanel
            result={book.data}
            teacherName={draft.teacher ? teacherName(draft.teacher, locale) : ''}
            tz={draft.tz}
            onDone={leave}
            next={subscriptionHref(draft, book.data)}
          />
        ) : (
          <WizardStep
            step={step}
            steps={steps}
            draft={draft}
            patch={patch}
            update={update}
            go={go}
            requestId={requestId}
            booking={{
              busy: book.isPending,
              failure: book.isError ? bookFailure(book.error, cycle, tz) : null,
              submit,
              choice,
              reset: book.reset,
            }}
          />
        )}
      </KeyboardScroll>
    </>
  );
}
