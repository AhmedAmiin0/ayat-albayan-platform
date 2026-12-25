import { t, WizardSteps } from '@ab/web-kit';
import type { BookingStepsProps } from './BookingSteps.types';

/** The booking's steps by their names (the kit's WizardSteps). */
export function BookingSteps({ steps, step }: BookingStepsProps) {
  const labels = steps.map((key) => t.booking.steps[key]);
  return <WizardSteps labels={labels} current={steps.indexOf(step)} stepOf={t.booking.stepOf} />;
}
