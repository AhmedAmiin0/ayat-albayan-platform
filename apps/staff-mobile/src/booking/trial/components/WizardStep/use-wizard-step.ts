import { useBookingMode } from '@/booking/shared/booking-mode';
import type { StepArgs, WizardStepProps } from './WizardStep.types';

export function useWizardStep(props: WizardStepProps): StepArgs {
  const next = props.steps[props.steps.indexOf(props.step) + 1] ?? 'confirm';
  return { ...props, next, sales: useBookingMode() === 'sales' };
}
