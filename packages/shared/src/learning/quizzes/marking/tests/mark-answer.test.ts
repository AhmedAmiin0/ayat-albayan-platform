import { describe, expect, it } from 'vitest';
import { markAnswer, rightAnswer } from '..';
import { shownOrders, type QuizAnswer, type QuizQuestion } from '../../questions';
import { aQuestion } from '../../testing';

const SEEDS = Array.from({ length: 60 }, (_, i) => i * 7919 - 200_000);
const AT = { seed: 7, no: 1 };
const mark = (question: QuizQuestion, answer: QuizAnswer | null, points = 16) =>
  markAnswer({ question, points }, answer, AT);

/** The shown places that put the written items in this order. */
const picksFor = (question: QuizQuestion, written: readonly number[]): number[] => {
  const [order = []] = shownOrders(question, AT);
  return written.map((item) => order.indexOf(item));
};

describe('markAnswer', () => {
  it('gives full points for the right answer of every kind, however it was mixed', () => {
    for (const kind of ['choice', 'pairs', 'order', 'verse'] as const) {
      for (const seed of SEEDS) {
        const at = { seed, no: 3 };
        const answer = rightAnswer(aQuestion(kind), at);
        expect(markAnswer({ question: aQuestion(kind), points: 7 }, answer, at)).toBe(7);
      }
    }
  });

  it('gives a choice all or nothing', () => {
    expect(mark(aQuestion('choice'), { kind: 'choice', pick: 0 })).toBe(16);
    expect(mark(aQuestion('choice'), { kind: 'choice', pick: 1 })).toBe(0);
  });

  it('gives pairs their share, floored to a quarter point', () => {
    const pairs = aQuestion('pairs');
    const [first = 0, second = 0, third = 0] = picksFor(pairs, [0, 1, 2]);
    expect(mark(pairs, { kind: 'pairs', picks: [first, null, null] })).toBe(5);
    expect(mark(pairs, { kind: 'pairs', picks: [first, second, null] })).toBe(10);
    expect(mark(pairs, { kind: 'pairs', picks: [first, third, second] })).toBe(5);
    expect(mark(pairs, { kind: 'pairs', picks: [null, null, null] })).toBe(0);
  });

  it('counts the items of an order that stand in their place', () => {
    const order = aQuestion('order');
    expect(mark(order, { kind: 'order', picks: picksFor(order, [0, 2, 1]) })).toBe(5);
    expect(mark(order, { kind: 'order', picks: picksFor(order, [1, 2, 0]) })).toBe(0);
  });

  it('gives an order handed in as it was shown less than full points', () => {
    for (const seed of SEEDS) {
      const item = { question: aQuestion('order'), points: 16 };
      expect(markAnswer(item, { kind: 'order', picks: [0, 1, 2] }, { seed, no: 1 })).toBeLessThan(
        16,
      );
    }
  });

  it('counts the gaps of a verse one by one', () => {
    const verse = aQuestion('verse');
    const second = { word: '1:2:3', options: ['1:2:3', '1:2:1', '1:2:2'] };
    const two: QuizQuestion = { ...verse, gaps: [...verse.gaps, second] };
    const full = rightAnswer(two, AT);
    const picks = full.kind === 'verse' ? full.picks : [];
    expect(mark(two, { kind: 'verse', picks })).toBe(16);
    expect(mark(two, { kind: 'verse', picks: [picks[0] ?? null, null] })).toBe(8);
    expect(mark(two, { kind: 'verse', picks: [null, null] })).toBe(0);
  });

  it('leaves a written answer to a person, an empty one is simply 0', () => {
    expect(mark(aQuestion('text'), { kind: 'text', text: 'خمسة' })).toBeNull();
    expect(mark(aQuestion('text'), { kind: 'text', text: '' })).toBe(0);
  });

  it('gives 0 without an answer or with one of another question', () => {
    expect(mark(aQuestion('choice'), null)).toBe(0);
    expect(mark(aQuestion('text'), null)).toBe(0);
    expect(mark(aQuestion('choice'), { kind: 'text', text: 'أ' })).toBe(0);
    expect(mark(aQuestion('choice'), { kind: 'choice', pick: 5 })).toBe(0);
  });
});

describe('rightAnswer', () => {
  it('is the model answer for a written question', () => {
    expect(rightAnswer(aQuestion('text'), AT)).toEqual({ kind: 'text', text: 'خمسة أركان' });
  });
});
