import type { AutomationStep } from '@ab/shared';

export interface ConditionFieldsProps {
  step: Extract<AutomationStep, { kind: 'condition' }>;
  onChange: (step: AutomationStep) => void;
}
