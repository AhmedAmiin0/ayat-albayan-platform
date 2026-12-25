import type { AutomationStep } from '@ab/shared';

export interface SendFieldsProps {
  step: Extract<AutomationStep, { kind: 'send' }>;
  onChange: (step: AutomationStep) => void;
}
