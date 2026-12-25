import type { StepKind } from '@ab/shared';
import type { InsertAt } from '@/features/crm/automations/tree';

export interface AddStepProps {
  at: InsertAt;
  onAdd: (at: InsertAt, kind: StepKind) => void;
}
