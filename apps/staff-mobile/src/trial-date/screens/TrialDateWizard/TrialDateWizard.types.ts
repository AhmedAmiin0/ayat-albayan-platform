import type { TrialHistory } from '@ab/shared';
import type { Program } from '@ab/catalog';
import type { useTrialDateWizard } from './use-trial-date-wizard';

export type Step = 'teacher' | 'slot' | 'confirm';

export interface TrialDateWizardProps {
  history: TrialHistory;
  title: string;
  program: Program;
  fallback: () => void;
}

/** What each step's view reads: the wizard's state and the trial it books. */
export interface StepViewProps {
  wizard: ReturnType<typeof useTrialDateWizard>;
  history: TrialHistory;
  program: Program;
}
