export interface WizardStepsProps {
  /** Each step's name, in order. */
  labels: readonly string[];
  /** The index of the step on screen. */
  current: number;
  /** «Step {n} of {total}» in the reader's language. */
  stepOf: string;
}

/** A step's dot: done, here, still to come. */
export type StepShape = 'fill' | 'half' | 'hollow';
