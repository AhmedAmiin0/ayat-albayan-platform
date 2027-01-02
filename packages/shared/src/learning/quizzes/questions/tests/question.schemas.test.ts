import { describe, expect, it } from 'vitest';
import { quizQuestion } from '..';
import { aQuestion, text } from '../../testing';

const issuesOf = (question: unknown): string[] =>
  quizQuestion.safeParse(question).error?.issues.map((issue) => issue.message) ?? [];
const fits = (question: unknown): boolean => quizQuestion.safeParse(question).success;

describe('quizQuestion', () => {
  it.each(['choice', 'pairs', 'order', 'verse', 'text'] as const)('accepts a %s', (kind) => {
    expect(issuesOf(aQuestion(kind))).toEqual([]);
  });

  it('refuses a right choice that is not there', () => {
    expect(issuesOf({ ...aQuestion('choice'), right: 3 })).toEqual(['right_choice']);
  });

  it('refuses the same choice, item or pair side twice: the child could not tell them apart', () => {
    const twice = [text('أ'), text('أ')];
    const sides = (left: string, right: string) => ({ left: text(left), right: text(right) });
    expect(issuesOf({ ...aQuestion('choice'), choices: twice, right: 0 })).toEqual(['same_item']);
    const alike = [text('أ'), text('أ\u200F')];
    expect(issuesOf({ ...aQuestion('choice'), choices: alike, right: 0 })).toEqual(['same_item']);
    expect(issuesOf({ ...aQuestion('order'), items: [...twice, text('ب')] })).toEqual([
      'same_item',
    ]);
    expect(issuesOf({ ...aQuestion('pairs'), pairs: [sides('أ', 'ج'), sides('ب', 'ج')] })).toEqual([
      'same_item',
    ]);
    expect(issuesOf({ ...aQuestion('pairs'), pairs: [sides('أ', 'ج'), sides('أ', 'د')] })).toEqual([
      'same_item',
    ]);
  });

  it('keeps the counts of each kind', () => {
    const items = (n: number) => Array.from({ length: n }, (_, i) => text(`${i}`));
    const pairs = (n: number) => items(n).map((left, i) => ({ left, right: text(`r${i}`) }));
    const { stem } = aQuestion('choice');
    expect([1, 2, 5, 6].map((n) => fits({ ...aQuestion('choice'), choices: items(n) }))).toEqual([
      false,
      true,
      true,
      false,
    ]);
    expect([2, 3, 7, 8].map((n) => fits({ ...aQuestion('order'), items: items(n) }))).toEqual([
      false,
      true,
      true,
      false,
    ]);
    expect([1, 2, 6, 7].map((n) => fits({ ...aQuestion('pairs'), pairs: pairs(n) }))).toEqual([
      false,
      true,
      true,
      false,
    ]);
    expect(
      [0, 1, 6, 7].map((n) =>
        fits({ ...aQuestion('choice'), stem: stem.concat(items(n)).slice(1) }),
      ),
    ).toEqual([false, true, true, false]);
  });
});

describe('a verse question', () => {
  const verse = aQuestion('verse');

  it('hides words of its own ayah only, each once', () => {
    const [gap] = verse.gaps;
    const other = { word: '2:255:1', options: ['2:255:1', '2:255:2', '2:255:3'] };
    expect(issuesOf({ ...verse, gaps: [other] })).toEqual(['gap_outside']);
    expect(issuesOf({ ...verse, gaps: [gap, other] })).toEqual(['gap_outside']);
    const second = { word: '1:2:3', options: ['1:2:3', '1:2:1', '1:2:2'] };
    expect(issuesOf({ ...verse, gaps: [gap, second] })).toEqual([]);
    expect(issuesOf({ ...verse, gaps: [gap, gap] })).toEqual(['same_item']);
  });

  it('offers three different words with the hidden one among them', () => {
    const options = ['1:2:1', '1:2:2', '1:2:3'];
    expect(issuesOf({ ...verse, gaps: [{ word: '1:2:4', options }] })).toEqual(['gap_options']);
    expect(
      issuesOf({ ...verse, gaps: [{ word: '1:2:1', options: ['1:2:1', '1:2:1', '1:2:2'] }] }),
    ).toEqual(['gap_options']);
  });

  it('refuses a word past the last one of its ayah', () => {
    expect(
      fits({ ...verse, gaps: [{ word: '1:2:5', options: ['1:2:5', '1:2:1', '1:2:2'] }] }),
    ).toBe(false);
  });

  it('refuses a second spelling of a word: two of the three would be the same', () => {
    expect(
      fits({ ...verse, gaps: [{ word: '1:2:4', options: ['1:2:4', '1:2:04', '1:2:2'] }] }),
    ).toBe(false);
  });
});
