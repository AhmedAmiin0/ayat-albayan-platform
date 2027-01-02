import type { StepLines, StudentSteps } from '@ab/client-core';

export interface StudentRowProps {
  steps: Pick<StudentSteps, 'steps' | 'current' | 'pick'>;
  lines: Pick<StepLines, 'count' | 'notice' | 'failed'>;
}
