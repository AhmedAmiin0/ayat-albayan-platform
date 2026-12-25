import type { AutomationStep } from '@ab/shared';

export interface StepPanelProps {
  step: AutomationStep;
  onChange: (step: AutomationStep) => void;
  onRemove: () => void;
}
