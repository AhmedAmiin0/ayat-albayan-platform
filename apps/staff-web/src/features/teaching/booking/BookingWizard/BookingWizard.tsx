import { t } from '@ab/web-kit';
import { GapChip } from '@/features/teaching/booking/steps/slots/GapChip';
import { WizardBody } from '@/features/teaching/booking/WizardBody';
import { WizardSteps } from '@/features/teaching/booking/WizardSteps';
import type { BookingWizardProps } from './BookingWizard.types';
import { useBookingWizard } from './use-booking-wizard';
import { wizardDone } from './wizard-done';
import { WizardFooter } from './WizardFooter';

export type { BookingWizardProps } from './BookingWizard.types';

/** R-SCH-06, R-LEAD-06, R-SCH-10: one filled primary per step; every step change moves focus. */
export function BookingWizard(props: BookingWizardProps) {
  const { primary, siblings, onOpenStudent, hint = null, missedLessonId, exit } = props;
  const w = useBookingWizard(props);
  const { draft, step } = w;

  const done = wizardDone(w);
  if (done) return done;

  return (
    <>
      {hint?.startsAt && <GapChip startsAt={hint.startsAt} />}
      <WizardSteps steps={w.steps} step={step} />
      <section
        ref={w.section}
        tabIndex={-1}
        aria-label={t.booking.steps[step]}
        className="outline-none"
      >
        <WizardBody
          step={step}
          draft={draft}
          patch={w.patch}
          primary={primary}
          siblings={siblings}
          onOpenStudent={(id) => onOpenStudent(id, draft.kind)}
          hint={hint}
          missedLessonId={missedLessonId}
          onGoto={w.setStep}
          onBooked={w.setBooked}
          onTrialDone={w.setTrialDone}
        />
      </section>
      {w.fillRequired && <p className="mt-3 text-xs text-ink-3">{t.booking.fillRequired}</p>}
      {w.courseNeedsCheck && (
        <p className="mt-3 text-xs text-ink-3">{t.booking.courseNeedsCheck}</p>
      )}
      <WizardFooter index={w.index} step={step} ready={w.ready} exit={exit} go={w.go} />
    </>
  );
}
