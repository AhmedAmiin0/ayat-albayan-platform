import { t, WizardSteps } from '@ab/web-kit';
import type { BookingStepsProps } from './BookingSteps.types';
import { stepNames } from './booking-steps.helpers';

/** The booking's steps by their names (the kit's WizardSteps). */
export function BookingSteps({ steps, step }: BookingStepsProps) {
  return (
    <WizardSteps
      labels={stepNames(steps)}
      current={steps.indexOf(step)}
      stepOf={t.booking.stepOf}
    />
  );
}
