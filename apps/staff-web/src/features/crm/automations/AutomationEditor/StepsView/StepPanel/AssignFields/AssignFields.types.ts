import type { AutomationStep } from '@ab/shared';

export interface AssignFieldsProps {
  step: Extract<AutomationStep, { kind: 'assign' }>;
  onChange: (step: AutomationStep) => void;
}
