import { walkSteps, type AutomationStep, type StepKind } from '@ab/shared';
import type { InsertAt } from './step-edit.types';

const TEMPLATES: { [K in StepKind]: (key: string) => Extract<AutomationStep, { kind: K }> } = {
  wait: (key) => ({ kind: 'wait', key, span: { kind: 'minutes', minutes: 60 } }),
  send: (key) => ({
    kind: 'send',
    key,
    message: { kind: 'template', template_key: '', params: {} },
  }),
  condition: (key) => ({ kind: 'condition', key, test: { kind: 'answered' }, yes: [], no: [] }),
  tag: (key) => ({ kind: 'tag', key, op: 'add', tag_id: '' }),
  assign: (key) => ({ kind: 'assign', key, to: 'turn' }),
  end: (key) => ({ kind: 'end', key }),
};

/** A fresh step of `kind` with the first «step-n» key the tree does not hold. */
export function newStep(kind: StepKind, tree: readonly AutomationStep[]): AutomationStep {
  const taken = new Set(walkSteps(tree).map((w) => w.step.key));
  const n = Array.from({ length: taken.size + 1 }, (_, i) => i + 1).find(
    (i) => !taken.has(`step-${i}`),
  );
  return TEMPLATES[kind](`step-${n ?? taken.size + 1}`);
}

const mapLists = (
  tree: readonly AutomationStep[],
  edit: (list: readonly AutomationStep[]) => AutomationStep[],
): AutomationStep[] =>
  edit(tree).map((step) =>
    step.kind === 'condition'
      ? { ...step, yes: mapLists(step.yes, edit), no: mapLists(step.no, edit) }
      : step,
  );

const afterKey =
  (key: string | null, step: AutomationStep) => (list: readonly AutomationStep[]) => {
    const at = key === null ? 0 : list.findIndex((s) => s.key === key) + 1;
    return at === 0 && key !== null ? [...list] : [...list.slice(0, at), step, ...list.slice(at)];
  };

/** Puts `step` after a step (null: first of the whole tree), or first in a condition's branch. */
export function insertStep(
  tree: readonly AutomationStep[],
  at: InsertAt,
  step: AutomationStep,
): AutomationStep[] {
  if (at.kind === 'after')
    return at.key === null ? [step, ...tree] : mapLists(tree, afterKey(at.key, step));
  const into = (s: AutomationStep): AutomationStep =>
    s.key === at.key && s.kind === 'condition' ? { ...s, [at.branch]: [step, ...s[at.branch]] } : s;
  return mapLists(tree, (list) => list.map(into));
}

/** Swaps the step holding `step.key` for `step`; a condition keeps the branches it is given. */
export const replaceStep = (
  tree: readonly AutomationStep[],
  step: AutomationStep,
): AutomationStep[] => mapLists(tree, (list) => list.map((s) => (s.key === step.key ? step : s)));

/** Removes a step anywhere; a condition goes with both its branches. */
export const removeStep = (tree: readonly AutomationStep[], key: string): AutomationStep[] =>
  mapLists(tree, (list) => list.filter((s) => s.key !== key));
