import type { StepsViewProps } from './StepsView.types';

/** The column's shared context: which step is picked, the problems by step, the edits. */
export function stepsViewOf({ draft, problems }: StepsViewProps) {
  const byStep = new Map(
    problems.flatMap((p) => (p.step_key === null ? [] : [[p.step_key, p] as const])),
  );
  return {
    steps: draft.draft?.steps ?? [],
    picked: draft.picked,
    replace: draft.replace,
    remove: () => draft.remove(draft.pickedKey ?? ''),
    add: draft.add,
    close: () => draft.pick(null),
    list: { pickedKey: draft.pickedKey, problems: byStep, onPick: draft.pick, onAdd: draft.add },
  };
}
