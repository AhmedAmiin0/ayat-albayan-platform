import type { AutomationStep, PublishProblem, StepKind } from '@ab/shared';
import type { InsertAt } from '@/features/crm/automations/tree';

export interface StepListContext {
  pickedKey: string | null;
  problems: ReadonlyMap<string, PublishProblem>;
  onPick: (key: string) => void;
  onAdd: (at: InsertAt, kind: StepKind) => void;
}

export interface StepListProps {
  steps: readonly AutomationStep[];
  depth: number;
  ctx: StepListContext;
}
