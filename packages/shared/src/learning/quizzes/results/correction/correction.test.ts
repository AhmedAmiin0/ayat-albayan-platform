import { describe, expect, it } from 'vitest';
import { afterCorrection, correctionRefusal } from '.';
import type { QuizBody } from '../../bank';
import { markQuiz, quizSum, type QuizSum } from '../../marking';
import { itemKey, type QuestionOf, type QuizQuestion } from '../../questions';
import { aQuestion, aQuiz, text } from '../../testing';

const refusal = (before: QuizQuestion, after: QuizQuestion, points = 16) =>
  correctionRefusal(aQuiz().askThis(before).build(), aQuiz().askThis(after, points).build());

const pairs = aQuestion('pairs');
const rights = pairs.pairs.map(({ right }) => right);
/** Each left side with the right side of the next. */
const turned: QuestionOf<'pairs'> = {
  ...pairs,
  pairs: pairs.pairs.map((pair, i) => ({ ...pair, right: rights[(i + 1) % 3] ?? pair.right })),
};
const order = aQuestion('order');
const reversed: QuestionOf<'order'> = { ...order, items: [...order.items].reverse() };

describe('correctionRefusal: only the right answer may change', () => {
  it.each([
    ['another right choice', aQuestion('choice'), { ...aQuestion('choice'), right: 1 }],
    ['other partners', pairs, turned],
    ['another order', order, reversed],
    ['another model answer', aQuestion('text'), { ...aQuestion('text'), model: 'ستة' }],
    ['a clearer question', aQuestion('choice'), { ...aQuestion('choice'), stem: [text('اختر')] }],
  ])('allows %s', (_, before, after) => {
    expect(refusal(before, after)).toBeNull();
  });

  it('allows the offered words in another order, and refuses another word', () => {
    const verse = aQuestion('verse');
    const [gap] = verse.gaps;
    if (!gap) throw new Error('one gap');
    const offered = (options: string[]) => ({ ...verse, gaps: [{ ...gap, options }] });
    expect(refusal(verse, offered([...gap.options].reverse()))).toBeNull();
    expect(refusal(verse, offered(['1:2:4', '1:2:2', '1:2:1']))).toBe('questions_changed');
  });

  it('refuses another number of questions', () => {
    const [one, two] = [aQuiz().ask('choice').build(), aQuiz().ask('choice').ask('text').build()];
    expect(correctionRefusal(one, two)).toBe('questions_changed');
    expect(correctionRefusal(two, one)).toBe('questions_changed');
  });

  it('refuses another kind, other choices or other points: her answer would mean nothing', () => {
    const choice = aQuestion('choice');
    const fewer = { ...choice, choices: choice.choices.slice(0, 2) };
    const verse = aQuestion('verse');
    const gap = { word: '1:2:3', options: ['1:2:4', '1:2:3', '1:4:3'] };
    expect(refusal(choice, aQuestion('text'))).toBe('questions_changed');
    expect(refusal(choice, fewer)).toBe('questions_changed');
    expect(refusal(fewer, choice)).toBe('questions_changed');
    expect(refusal(pairs, { ...pairs, pairs: [...pairs.pairs].reverse() })).toBe(
      'questions_changed',
    );
    expect(refusal(verse, { ...verse, gaps: [gap] })).toBe('questions_changed');
    expect(refusal(choice, choice, 12)).toBe('questions_changed');
  });
});

describe('after a correction', () => {
  it('an answer given before counts by what was picked', () => {
    const picks = [...order.items].reverse().map(itemKey);
    const answers = { 1: { kind: 'order', picks } } as const;
    const points = (question: QuizQuestion) => {
      const body = aQuiz().askThis(question).build();
      return quizSum(body, markQuiz(body, answers)).points;
    };
    expect(points(order)).toBe(5);
    expect(points(reversed)).toBe(16);
  });

  it('lets nobody lose when that is ticked', () => {
    const [old, worse, better] = [16, 8, 24].map((points) => ({ points, out_of: 40, waiting: 0 }));
    if (!old || !worse || !better) throw new Error('three sums');
    const pointsAfter = (fresh: QuizSum, nobodyLoses: boolean) =>
      afterCorrection({ points: old.points, out_of: old.out_of }, fresh, nobodyLoses);
    expect(pointsAfter(worse, true)).toEqual({ points: 16, out_of: 40 });
    expect(pointsAfter(worse, false)).toEqual({ points: 8, out_of: 40 });
    expect(pointsAfter(better, true)).toEqual({ points: 24, out_of: 40 });
    expect(pointsAfter(better, false)).toEqual({ points: 24, out_of: 40 });
    const same = { points: 8, out_of: 20, waiting: 0 };
    expect(pointsAfter(same, true)).toEqual({ points: 8, out_of: 20 });
  });

  it('keeps the old sum while the new one still waits for a person', () => {
    const old = { points: 16, out_of: 40 };
    const open = { points: 4, out_of: 40, waiting: 1 };
    expect(afterCorrection(old, open, false)).toEqual(old);
    expect(afterCorrection(old, { ...open, points: 24 }, true)).toEqual(old);
  });

  it('keeps what the teacher gave for a written answer', () => {
    const answers = { 1: { kind: 'text', text: 'خمسة' } } as const;
    const model = (typed: string) =>
      aQuiz()
        .askThis({ ...aQuestion('text'), model: typed })
        .build();
    const sumOf = (body: QuizBody) => quizSum(body, markQuiz(body, answers, { 1: 12 }));
    const [before, after] = [sumOf(model('ستة')), sumOf(model('خمسة'))];
    expect(after).toEqual(before);
    expect(afterCorrection(before, after, true).points).toBe(12);
  });
});
