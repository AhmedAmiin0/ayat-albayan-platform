import { stepViews } from './step-views';
import type { WizardStepProps } from './WizardStep.types';
import { useWizardStep } from './use-wizard-step';

/** The wizard's current step; a slot step without a teacher shows the confirm step. */
export function WizardStep(props: WizardStepProps) {
  const args = useWizardStep(props);
  return stepViews[props.step](args);
}
