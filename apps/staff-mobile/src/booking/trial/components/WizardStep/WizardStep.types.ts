import type { BookFailure } from '@/booking/shared/booking-errors';
import type { StudentChoice, TrialDraft } from '@/booking/trial/lib/draft';
import type { Step } from '@/booking/trial/lib/steps';

export interface WizardStepProps {
  step: Step;
  /** Next or a pick moves to the one after step. */
  steps: readonly Step[];
  draft: TrialDraft;
  patch: (p: Partial<TrialDraft>) => void;
  go: (next: Step) => void;
  /** The wizard's request id: the invoice uploads under it, and the booking sends it. */
  requestId: string;
  booking: {
    busy: boolean;
    failure: BookFailure | null;
    submit: (choice?: StudentChoice) => void;
    /** Clears a failed attempt (a clash may go away with other days). */
    reset: () => void;
  };
}

/** What every step view reads: the props, the step after this one and the booking mode. */
export interface StepArgs extends WizardStepProps {
  next: Step;
  /** A salesperson registers a trial only: no booking type to pick. */
  sales: boolean;
}
