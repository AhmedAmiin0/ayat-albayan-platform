import type { PublishProblem } from '@ab/shared';

export interface ProblemListProps {
  problems: PublishProblem[];
  onJump: (stepKey: string | null) => void;
}
