import { teacherName } from '@ab/schedule';
import { t, BackButton, ScreenHeader, locale, KeyboardScroll } from '@ab/mobile-kit';
import { BookedPanel } from '@/booking/shared/BookedPanel';
import type { BookingLead } from '@/booking/trial/lib/draft';
import { subscriptionHref } from '@/booking/trial/lib/package-choice';
import type { Step } from '@/booking/trial/lib/steps';
import { useTrialWizard } from './use-trial-wizard';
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
  const w = useTrialWizard(lead, subscribe);
  const { book, draft, step } = w;
  return (
    <>
      <ScreenHeader
        title={w.title}
        subtitle={book.isSuccess ? undefined : `${w.position} · ${stepNames()[step]}`}
        leading={<BackButton busy={book.isPending} onPress={w.back} />}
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
            onDone={w.leave}
            next={subscriptionHref(draft, book.data)}
          />
        ) : (
          <WizardStep
            step={step}
            steps={w.steps}
            draft={draft}
            patch={w.patch}
            go={w.go}
            requestId={w.requestId}
            booking={{
              busy: book.isPending,
              failure: w.failure,
              submit: w.submit,
              reset: book.reset,
            }}
          />
        )}
      </KeyboardScroll>
    </>
  );
}
