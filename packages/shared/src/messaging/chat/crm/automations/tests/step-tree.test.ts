import { describe, expect, it } from 'vitest';
import type { StepNode } from '../step-tree.types';
import { branchStart, stepAfter, stepByKey } from '../index';

const leaf = (key: string): StepNode => ({ kind: 'end', key });
const TREE: StepNode[] = [
  leaf('a'),
  { kind: 'condition', key: 'c', yes: [leaf('y1'), leaf('y2')], no: [] },
  leaf('z'),
];

describe('moving through the tree (no jump back)', () => {
  it('goes to the next sibling, then up out of a list', () => {
    expect(stepAfter(TREE, 'a')).toBe('c');
    expect(stepAfter(TREE, 'y1')).toBe('y2');
    expect(stepAfter(TREE, 'y2')).toBe('z');
    expect(stepAfter(TREE, 'z')).toBeNull();
  });

  it('enters a branch, or passes an empty one', () => {
    expect(branchStart(TREE, 'c', 'yes')).toBe('y1');
    expect(branchStart(TREE, 'c', 'no')).toBe('z');
  });

  it('finds a step by its key; an unknown key is no step and has no next', () => {
    expect(stepByKey(TREE, 'y2')?.key).toBe('y2');
    expect(stepByKey(TREE, 'gone')).toBeNull();
    expect(stepAfter(TREE, 'gone')).toBeNull();
    expect(branchStart(TREE, 'a', 'yes')).toBeNull();
  });
});
