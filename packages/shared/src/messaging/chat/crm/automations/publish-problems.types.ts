import type { PublishProblemKind, StepKind, TriggerKind } from './automation-words.schemas';

/** What the server knows at publish: the templates usable on the sender, the starts built. */
export interface PublishFacts {
  templates: readonly string[];
  readyStarts: readonly TriggerKind[];
}

export interface PublishProblem {
  problem: PublishProblemKind;
  step_key: string | null;
  step_kind: StepKind | null;
}
