import { describe, expect, it } from 'vitest';
import { markQuiz, quizSum, textMark, textPoints } from '..';
import { itemKey } from '../../questions';
import { aQuiz, text } from '../../testing';

const body = aQuiz().ask('choice', 8).ask('text', 12).ask('choice', 4).build();

describe('markQuiz', () => {
  it('marks each question by its number, one without an answer is 0', () => {
    const answers = {
      1: { kind: 'choice', pick: itemKey(text('الصبح')) },
      2: { kind: 'text', text: 'خمسة' },
    } as const;
    expect(markQuiz(body, answers)).toEqual([8, null, 0]);
    expect(markQuiz(body, {})).toEqual([0, 0, 0]);
  });

  it('takes what a person gave for an answer only a person can read, and for no other', () => {
    const answers = {
      1: { kind: 'choice', pick: itemKey(text('الصبح')) },
      2: { kind: 'text', text: 'خمسة' },
    } as const;
    expect(markQuiz(body, answers, { 1: 0, 2: 6, 3: 4 })).toEqual([8, 6, 0]);
    expect(markQuiz(body, answers, { 2: 0 })).toEqual([8, 0, 0]);
    expect(markQuiz(body, answers, { 1: 0 })).toEqual([8, null, 0]);
    expect(markQuiz(body, {}, { 2: 12 })).toEqual([0, 0, 0]);
  });
});

describe('quizSum', () => {
  it('counts what waits for a person apart', () => {
    expect(quizSum(body, [8, null, 0])).toEqual({ points: 8, out_of: 24, waiting: 1 });
    expect(quizSum(body, [8, 6, 4])).toEqual({ points: 18, out_of: 24, waiting: 0 });
  });

  it('never gives more than a question is worth', () => {
    expect(quizSum(body, [40, 12, 4]).points).toBe(24);
  });
});

describe('textPoints', () => {
  it('has three buttons: all, half, nothing', () => {
    expect(textMark.options.map((mark) => textPoints(12, mark))).toEqual([12, 6, 0]);
    expect(textPoints(5, 'partly')).toBe(2);
  });
});
