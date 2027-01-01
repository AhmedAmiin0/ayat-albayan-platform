import { Button, t } from '@ab/web-kit';
import { GapChip } from '@/features/teaching/booking/steps/slots/GapChip';
import { WizardBody } from '@/features/teaching/booking/WizardBody';
import { WizardSteps } from '@/features/teaching/booking/WizardSteps';
import { BackButton } from './BackButton';
import type { BookingWizardProps } from './BookingWizard.types';
import { useBookingWizard } from './use-booking-wizard';
import { WizardDone } from './WizardDone';

/** R-SCH-06, R-LEAD-06, R-SCH-10: one filled primary per step; every step change moves focus. */
export function BookingWizard(props: BookingWizardProps) {
  const v = useBookingWizard(props);
  if (v.isDone) return <WizardDone sent={v.typed} booked={v.booked} trialDone={v.trialDone} />;
  return (
    <>
      {props.hint?.startsAt && <GapChip startsAt={props.hint.startsAt} />}
      <WizardSteps steps={v.steps} step={v.step} />
      <section
        ref={v.section}
        tabIndex={-1}
        aria-label={t.booking.steps[v.step]}
        className="outline-none"
      >
        <WizardBody
          step={v.step}
          draft={v.draft}
          patch={v.patch}
          primary={props.primary}
          siblings={props.siblings}
          onOpenStudent={v.onOpenStudent}
          hint={props.hint ?? null}
          missedLessonId={props.missedLessonId}
          onGoto={v.setStep}
          onBooked={v.setBooked}
          onTrialDone={v.setTrialDone}
        />
      </section>
      {v.missing && <p className="mt-3 text-xs text-ink-3">{v.missing}</p>}
      <div className="mt-6 flex items-center justify-between gap-3 border-t border-rule pt-4">
        <BackButton isFirst={v.isFirst} exit={props.exit} onBack={v.onBack} />
        {v.step !== 'review' && (
          <Button type="button" disabled={!v.isReady} onClick={v.onNext}>
            {t.booking.next}
          </Button>
        )}
      </div>
    </>
  );
}
