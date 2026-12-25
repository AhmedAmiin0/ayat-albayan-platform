import type { StepNode } from './step-tree.types';

/** One list on the way to a step and the step's place in it, outermost first. */
interface Place {
  list: readonly StepNode[];
  index: number;
}

const branchesOf = (step: StepNode): readonly (readonly StepNode[])[] =>
  step.kind === 'condition' ? [step.yes, step.no] : [];

function pathTo(list: readonly StepNode[], key: string): Place[] | null {
  for (const [index, step] of list.entries()) {
    if (step.key === key) return [{ list, index }];
    const inner = branchesOf(step)
      .map((branch) => pathTo(branch, key))
      .find((found) => found !== null);
    if (inner) return [{ list, index }, ...inner];
  }
  return null;
}

export function stepByKey<S extends StepNode>(steps: readonly S[], key: string): S | null {
  const path = pathTo(steps, key);
  const last = path?.at(-1);
  return last ? ((last.list[last.index] as S | undefined) ?? null) : null;
}

/** The step after this one: the next sibling, else the next one out of the enclosing list. */
export function stepAfter(steps: readonly StepNode[], key: string): string | null {
  const path = pathTo(steps, key) ?? [];
  const next = path
    .toReversed()
    .map(({ list, index }) => list[index + 1])
    .find((step) => step !== undefined);
  return next?.key ?? null;
}

/** The first step of a condition's branch; an empty branch passes on to the step after. */
export function branchStart(
  steps: readonly StepNode[],
  key: string,
  branch: 'yes' | 'no',
): string | null {
  const step = stepByKey(steps, key);
  if (step?.kind !== 'condition') return null;
  return step[branch][0]?.key ?? stepAfter(steps, key);
}
