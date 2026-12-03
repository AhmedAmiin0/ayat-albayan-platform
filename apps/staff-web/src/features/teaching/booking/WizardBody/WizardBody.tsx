import { STEP_PANES } from './step-panes';
import type { WizardBodyProps } from './WizardBody.types';

/** The wizard owns the chrome: step list, next and back. */
export function WizardBody(props: WizardBodyProps) {
  const pane = STEP_PANES[props.step];
  return pane(props);
}
