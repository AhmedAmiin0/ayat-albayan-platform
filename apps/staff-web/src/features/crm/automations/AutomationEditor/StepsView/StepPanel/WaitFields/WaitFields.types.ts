import type { AutomationStep } from '@ab/shared';

export interface WaitFieldsProps {
  step: Extract<AutomationStep, { kind: 'wait' }>;
  onChange: (step: AutomationStep) => void;
}
