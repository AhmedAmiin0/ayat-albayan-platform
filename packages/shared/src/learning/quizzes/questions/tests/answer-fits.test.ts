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
  ] as const)('%s with %o: %s', (kind, answer, holds) => {
    expect(fits(kind, answer)).toBe(holds);
  });

  it('lets two gaps take the same word: each has its own list', () => {
    const verse = aQuestion('verse');
    const second = { word: '1:2:3', options: ['1:2:1', '1:2:4', '1:2:3'] };
    const both = { ...verse, gaps: [...verse.gaps, second] };
    expect(answerFits(both, { kind: 'verse', picks: ['1:2:4', '1:2:4'] })).toBe(true);
  });
});
