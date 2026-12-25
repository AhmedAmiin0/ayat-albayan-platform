import { describe, expect, it } from 'vitest';
import { shownOrders } from '../shown-orders';
import { aQuestion } from '../../../testing';

const SEEDS = Array.from({ length: 200 }, (_, i) => i * 7919 - 500_000);
const WRITTEN = [0, 1, 2];
const PINNED = [[[0, 1, 2]], [[1, 2, 0]], [[1, 0, 2]]];

describe('shownOrders', () => {
  it('mixes one list for pairs and order, one per gap of a verse, none elsewhere', () => {
    const verse = aQuestion('verse');
    const two = {
      ...verse,
      gaps: [...verse.gaps, { word: '1:2:3', options: ['1:2:1', '1:2:2', '1:2:3'] }],
    };
    const lists = [
      aQuestion('choice'),
      aQuestion('text'),
      aQuestion('pairs'),
      aQuestion('order'),
      two,
    ].map((question) => shownOrders(question, { seed: 5, no: 1 }).length);
    expect(lists).toEqual([0, 0, 1, 1, 2]);
  });

  it('is the same for the same child and question, on every device', () => {
    const at = { seed: 42, no: 3 };
    expect(shownOrders(aQuestion('order'), at)).toEqual(shownOrders(aQuestion('order'), at));
  });

  it('mixes as it always did: her open attempt reads the same after an update', () => {
    const at = { seed: 42, no: 3 };
    const kinds = ['pairs', 'order', 'verse'] as const;
    expect(kinds.map((kind) => shownOrders(aQuestion(kind), at))).toEqual(PINNED);
  });

  it('never shows an order question solved', () => {
    for (const seed of SEEDS) {
      expect(shownOrders(aQuestion('order'), { seed, no: 2 })).not.toEqual([WRITTEN]);
    }
  });

  it('keeps every order possible for pairs, else two pairs would always be crossed', () => {
    const [left, right] = aQuestion('pairs').pairs;
    const two = { ...aQuestion('pairs'), pairs: [left, right].flatMap((pair) => pair ?? []) };
    const seen = SEEDS.map((seed) => String(shownOrders(two, { seed, no: 1 })));
    const straight = seen.filter((order) => order === '0,1').length;
    expect(straight).toBeGreaterThan(70);
    expect(straight).toBeLessThan(130);
  });

  it('differs between children, questions and gaps', () => {
    const verse = aQuestion('verse');
    const spread = (seen: number[][]) => new Set(seen.map(String)).size;
    const order = aQuestion('order');
    expect(spread(SEEDS.flatMap((seed) => shownOrders(order, { seed, no: 1 })))).toBe(5);
    expect(spread(SEEDS.flatMap((_, no) => shownOrders(order, { seed: 9, no })))).toBe(5);
    const three = { ...verse, gaps: [...verse.gaps, ...verse.gaps, ...verse.gaps] };
    const same = SEEDS.filter((seed) => spread(shownOrders(three, { seed, no: 1 })) === 1).length;
    expect(same).toBeLessThan(20);
  });
});
