import type { AutomationTrigger } from '@ab/shared';

export interface TriggerFieldsProps {
  trigger: AutomationTrigger | null;
  onChange: (trigger: AutomationTrigger | null) => void;
}
