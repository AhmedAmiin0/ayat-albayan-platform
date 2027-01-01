import type { StudentSteps } from '@ab/client-core';

export interface StudentRowProps {
  steps: Pick<StudentSteps, 'steps' | 'current' | 'sentCount' | 'pick'>;
}
