import { describe, expect, it } from 'vitest';
import { markAnswer, rightAnswer } from '..';
import { itemKey, type QuizAnswer, type QuizQuestion } from '../../questions';
import { aQuestion, text } from '../../testing';

const mark = (question: QuizQuestion, answer: QuizAnswer | null, points = 16) =>
  markAnswer({ question, points }, answer);
const keys = (...typed: string[]) => typed.map((one) => itemKey(text(one)));

describe('markAnswer', () => {
  it.each(['choice', 'pairs', 'order', 'verse'] as const)(
    'gives full points for the right answer of a %s',
    (kind) => {
      expect(mark(aQuestion(kind), rightAnswer(aQuestion(kind)), 7)).toBe(7);
    },
  );

  it('gives a choice all or nothing', () => {
    const [right = '', wrong = ''] = keys('الصبح', 'الليل');
    expect(mark(aQuestion('choice'), { kind: 'choice', pick: right })).toBe(16);
    expect(mark(aQuestion('choice'), { kind: 'choice', pick: wrong })).toBe(0);
  });

  it('gives pairs their share, floored to a quarter point', () => {
    const [one = '', two = '', three = ''] = keys('1', '2', '3');
    const points = (...picks: (string | null)[]) =>
      mark(aQuestion('pairs'), { kind: 'pairs', picks });
    expect(points(one, null, null)).toBe(5);
    expect(points(one, two, null)).toBe(10);
    expect(points(one, three, two)).toBe(5);
    expect(points(null, null, null)).toBe(0);
  });

  it('counts the items of an order that stand in their place', () => {
    const [dawn = '', noon = '', afternoon = ''] = keys('الفجر', 'الظهر', 'العصر');
    const points = (...picks: string[]) => mark(aQuestion('order'), { kind: 'order', picks });
    expect(points(dawn, afternoon, noon)).toBe(5);
    expect(points(noon, afternoon, dawn)).toBe(0);
  });

  it('counts the gaps of a verse one by one', () => {
    const verse = aQuestion('verse');
    const second = { word: '1:2:3', options: ['1:2:3', '1:2:1', '1:2:2'] };
    const two: QuizQuestion = { ...verse, gaps: [...verse.gaps, second] };
    const points = (...picks: (string | null)[]) => mark(two, { kind: 'verse', picks });
    expect(points('1:2:4', '1:2:3')).toBe(16);
    expect(points('1:2:4', null)).toBe(8);
    expect(points('1:2:3', '1:2:1')).toBe(0);
    expect(points(null, null)).toBe(0);
  });

  it('leaves a written answer to a person, an empty one is simply 0', () => {
    expect(mark(aQuestion('text'), { kind: 'text', text: 'خمسة' })).toBeNull();
    expect(mark(aQuestion('text'), { kind: 'text', text: '' })).toBe(0);
  });

  it('gives 0 without an answer or with one of another question', () => {
    const [other = ''] = keys('القمر');
    expect(mark(aQuestion('choice'), null)).toBe(0);
    expect(mark(aQuestion('text'), null)).toBe(0);
    expect(mark(aQuestion('choice'), { kind: 'text', text: 'أ' })).toBe(0);
    expect(mark(aQuestion('choice'), { kind: 'choice', pick: other })).toBe(0);
  });
});

describe('rightAnswer', () => {
  it('is the model answer for a written question', () => {
    expect(rightAnswer(aQuestion('text'))).toEqual({ kind: 'text', text: 'خمسة أركان' });
  });
});
