import { describe, expect, it } from 'vitest';
import { automationStepsSchema } from '../index';

// Property tests over generated trees (a seeded generator: every run sees the same cases).

function generator(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1_103_515_245 + 12_345) % 2_147_483_648;
    return state / 2_147_483_648;
  };
}

interface Made {
  tree: unknown[];
  count: number;
  deepest: number;
}

interface Gen {
  rand: () => number;
  next: () => string;
}

/** One step: a condition holding a list one level down, or an end that may jump back. */
function makeStep(gen: Gen, level: number): Made {
  if (level < 5 && gen.rand() < 0.4) {
    const yes = makeList(gen, level + 1);
    const step = {
      kind: 'condition',
      key: gen.next(),
      test: { kind: 'answered' },
      yes: yes.tree,
      no: [],
    };
    return { tree: [step], count: 1 + yes.count, deepest: Math.max(level, yes.deepest) };
  }
  const goBack = gen.rand() < 0.05;
  const step = { kind: 'end', key: gen.next(), ...(goBack ? { goto: 'k0' } : {}) };
  return { tree: [step], count: 1, deepest: goBack ? 99 : level };
}

function makeList(gen: Gen, level: number): Made {
  const steps = Array.from({ length: Math.floor(gen.rand() * 4) }, () => makeStep(gen, level));
  return {
    tree: steps.flatMap((s) => s.tree),
    count: steps.reduce((sum, s) => sum + s.count, 0),
    deepest: Math.max(0, ...steps.map((s) => s.deepest)),
  };
}

describe('no generated tree with a jump back, a fourth level or 21 steps passes', () => {
  it('agrees with the limits on 400 trees', () => {
    const rand = generator(7);
    for (let run = 0; run < 400; run += 1) {
      let n = 0;
      const made = makeList({ rand, next: () => `k${(n += 1)}` }, 1);
      const fits = made.count <= 20 && made.deepest <= 3;
      expect(automationStepsSchema.safeParse(made.tree).success).toBe(fits);
    }
  });
});
