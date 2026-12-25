import type { AutomationStep, PublishProblem } from '@ab/shared';

export interface StepCardProps {
  step: AutomationStep;
  picked: boolean;
  problem: PublishProblem | undefined;
  onPick: (key: string) => void;
}
