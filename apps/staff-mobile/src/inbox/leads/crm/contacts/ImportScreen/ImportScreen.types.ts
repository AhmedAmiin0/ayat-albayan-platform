import type { CrmImport } from '@ab/shared';

/** The board's four steps. */
export type ImportStep = 'pick' | 'map' | 'review' | 'run';

/** The wizard's choices before they are sent; a column's target is a pill key. */
export interface ImportChoices {
  mapping: readonly string[];
  rule: string;
  country: string;
  /** '' = no tag for every imported person. */
  tag: string;
  /** 'none', 'auto', or a person's id. */
  owner: string;
}

/** What the step parts are built from. */
export interface ImportStepsInput {
  step: ImportStep;
  job: CrmImport | null;
  choices: ImportChoices | null;
  busy: boolean;
  actions: {
    setChoices: (next: ImportChoices) => void;
    toReview: () => void;
    toPick: () => void;
    toMap: () => void;
    start: () => void;
    done: () => void;
  };
}
