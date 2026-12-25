import type { AutomationStep } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { insertStep, newStep, removeStep, replaceStep } from '@/features/crm/automations/tree';

const end = (key: string): AutomationStep => ({ kind: 'end', key });
const TREE: AutomationStep[] = [
  end('a'),
  { kind: 'condition', key: 'c', test: { kind: 'answered' }, yes: [end('y')], no: [] },
];

describe('editing the step tree (no jump back, keys unique)', () => {
  it('makes a new step with a key the tree does not hold', () => {
    const made = newStep('wait', TREE);
    expect(made).toEqual({ kind: 'wait', key: 'step-1', span: { kind: 'minutes', minutes: 60 } });
    expect(newStep('end', [end('step-1')]).key).toBe('step-2');
  });

  it('inserts after a step, at the start, or first in a branch', () => {
    const z = end('z');
    expect(insertStep(TREE, { kind: 'after', key: 'a' }, z).map((s) => s.key)).toEqual([
      'a',
      'z',
      'c',
    ]);
    expect(insertStep(TREE, { kind: 'after', key: null }, z)[0]?.key).toBe('z');
    const inNo = insertStep(TREE, { kind: 'into', key: 'c', branch: 'no' }, z)[1];
    expect(inNo?.kind === 'condition' && inNo.no.map((s) => s.key)).toEqual(['z']);
    const afterY = insertStep(TREE, { kind: 'after', key: 'y' }, z)[1];
    expect(afterY?.kind === 'condition' && afterY.yes.map((s) => s.key)).toEqual(['y', 'z']);
  });

  it('replaces and removes a step anywhere, a condition with its branches', () => {
    const swapped = replaceStep(TREE, { ...end('y'), kind: 'end' });
    expect(swapped).toEqual(TREE);
    expect(removeStep(TREE, 'c').map((s) => s.key)).toEqual(['a']);
    const noY = removeStep(TREE, 'y')[1];
    expect(noY?.kind === 'condition' && noY.yes).toEqual([]);
  });
});
