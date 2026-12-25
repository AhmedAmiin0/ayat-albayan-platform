import type { StepNode, TreeLimits, WalkedStep } from './step-tree.types';

const branchesOf = (step: StepNode): readonly (readonly StepNode[])[] =>
  step.kind === 'condition' ? [step.yes, step.no] : [];

/** Every step in order with its level (1 = top) and its parent condition's key. */
export function walkSteps(steps: readonly StepNode[], level = 1): WalkedStep[] {
  return steps.flatMap((step) => [
    { step, level },
    ...branchesOf(step).flatMap((list) => walkSteps(list, level + 1)),
  ]);
}

const hasRepeat = (keys: readonly string[]): boolean => new Set(keys).size !== keys.length;

/** Why a tree breaks the limits or repeats a key; null when it is fine. */
export function treeProblem(steps: readonly StepNode[], limits: TreeLimits): string | null {
  const walked = walkSteps(steps);
  if (walked.length > limits.steps) return 'too_many_steps';
  if (walked.some((w) => w.level > limits.levels)) return 'too_deep';
  return hasRepeat(walked.map((w) => w.step.key)) ? 'repeated_key' : null;
}
