import type { AutomationStep } from '@ab/shared';

export interface TagFieldsProps {
  step: Extract<AutomationStep, { kind: 'tag' }>;
  onChange: (step: AutomationStep) => void;
}
