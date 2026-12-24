import { describe, expect, it } from 'vitest';
import { answerFits, quizAnswer } from '..';
import { aQuestion } from '../../testing';

const fits = (kind: Parameters<typeof aQuestion>[0], answer: unknown) =>
  answerFits(aQuestion(kind), quizAnswer.parse(answer));

describe('answerFits', () => {
  it.each([
    ['choice', { kind: 'choice', pick: 2 }, true],
    ['choice', { kind: 'choice', pick: 3 }, false],
    ['choice', { kind: 'text', text: 'أ' }, false],
    ['pairs', { kind: 'pairs', picks: [2, null, 0] }, true],
    ['pairs', { kind: 'pairs', picks: [2, 1] }, false],
    ['pairs', { kind: 'pairs', picks: [2, 2, 0] }, false],
    ['pairs', { kind: 'pairs', picks: [3, 1, 0] }, false],
    ['order', { kind: 'order', picks: [2, 0, 1] }, true],
    ['order', { kind: 'order', picks: [2, 0, 0] }, false],
    ['order', { kind: 'order', picks: [0, 1, 2, 3] }, false],
    ['verse', { kind: 'verse', picks: [2] }, true],
    ['verse', { kind: 'verse', picks: [null] }, true],
    ['verse', { kind: 'verse', picks: [3] }, false],
    ['verse', { kind: 'verse', picks: [1, 1] }, false],
    ['text', { kind: 'text', text: 'جواب' }, true],
  ] as const)('%s with %o: %s', (kind, answer, holds) => {
    expect(fits(kind, answer)).toBe(holds);
  });

  it('lets two gaps take the same place of their own lists', () => {
    const verse = aQuestion('verse');
    const second = { word: '1:2:3', options: ['1:2:1', '1:2:2', '1:2:3'] };
    const both = { ...verse, gaps: [...verse.gaps, second] };
    expect(answerFits(both, { kind: 'verse', picks: [1, 1] })).toBe(true);
  });
});
