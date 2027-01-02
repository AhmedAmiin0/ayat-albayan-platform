import { describe, expect, it } from 'vitest';
import { answerFits, itemKey, quizAnswer, type QuestionKind } from '..';
import { aQuestion, text } from '../../testing';

const fits = (kind: QuestionKind, answer: unknown) =>
  answerFits(aQuestion(kind), quizAnswer.parse(answer));
const keys = (...typed: string[]) => typed.map((one) => itemKey(text(one)));
const [night = '', other = ''] = keys('الليل', 'القمر');
const [one = '', two = '', three = ''] = keys('1', '2', '3');
const [dawn = '', noon = '', afternoon = ''] = keys('الفجر', 'الظهر', 'العصر');

describe('answerFits', () => {
  it.each([
    ['choice', { kind: 'choice', pick: night }, true],
    ['choice', { kind: 'choice', pick: other }, false],
    ['choice', { kind: 'text', text: 'أ' }, false],
    ['pairs', { kind: 'pairs', picks: [three, null, one] }, true],
    ['pairs', { kind: 'pairs', picks: [three, two] }, false],
    ['pairs', { kind: 'pairs', picks: [three, three, one] }, false],
    ['pairs', { kind: 'pairs', picks: [other, two, one] }, false],
    ['order', { kind: 'order', picks: [afternoon, dawn, noon] }, true],
    ['order', { kind: 'order', picks: [afternoon, dawn, dawn] }, false],
    ['order', { kind: 'order', picks: [afternoon, dawn, noon, other] }, false],
    ['verse', { kind: 'verse', picks: ['1:4:3'] }, true],
    ['verse', { kind: 'verse', picks: [null] }, true],
    ['verse', { kind: 'verse', picks: ['1:2:1'] }, false],
    ['verse', { kind: 'verse', picks: ['1:2:4', '1:2:4'] }, false],
    ['text', { kind: 'text', text: 'جواب' }, true],
    ['text', { kind: 'choice', pick: night }, false],
    ['order', { kind: 'pairs', picks: [afternoon, dawn, noon] }, false],
  ] as const)('%s with %o: %s', (kind, answer, holds) => {
    expect(fits(kind, answer)).toBe(holds);
  });

  it('lets two gaps take the same word: each has its own list', () => {
    const verse = aQuestion('verse');
    const second = { word: '1:2:3', options: ['1:2:1', '1:2:4', '1:2:3'] };
    const both = { ...verse, gaps: [...verse.gaps, second] };
    expect(answerFits(both, { kind: 'verse', picks: ['1:2:4', '1:2:4'] })).toBe(true);
    expect(answerFits(both, { kind: 'verse', picks: ['1:2:4', '1:4:3'] })).toBe(false);
    expect(answerFits(both, { kind: 'verse', picks: ['1:2:4'] })).toBe(false);
  });
});

describe('quizAnswer', () => {
  const holds = (pick: string) => quizAnswer.safeParse({ kind: 'choice', pick }).success;

  it('names an item by its whole key and nothing else', () => {
    expect(['1', 'zz09abc'].map(holds)).toEqual([true, true]);
    expect(['', '-1', '1 ', 'zz09abcd', 'أ'].map(holds)).toEqual([
      false,
      false,
      false,
      false,
      false,
    ]);
  });

  it('names a picked word in one spelling only', () => {
    const pick = (word: string) => quizAnswer.safeParse({ kind: 'verse', picks: [word] }).success;
    expect(['1:2:4', '01:2:4'].map(pick)).toEqual([true, false]);
  });

  it('keeps a typed answer without the spaces around it', () => {
    expect(quizAnswer.parse({ kind: 'text', text: ' خمسة ' })).toEqual({
      kind: 'text',
      text: 'خمسة',
    });
  });
});
