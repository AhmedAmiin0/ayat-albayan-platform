import { describe, expect, it } from 'vitest';
import { quizBody, readyQuizBody } from '.';
import { aQuiz } from '../testing';

describe('quizBody', () => {
  it('may be empty while it is a draft, never when it is given', () => {
    const empty = aQuiz().build();
    expect(quizBody.safeParse(empty).success).toBe(true);
    expect(readyQuizBody.safeParse(empty).success).toBe(false);
    expect(readyQuizBody.safeParse(aQuiz().ask('choice').build()).success).toBe(true);
  });

  it('holds at most 40 questions of 1 to 10 points', () => {
    const { questions } = aQuiz().ask('choice').build();
    const many = (n: number) => ({
      ...aQuiz().build(),
      questions: Array.from({ length: n }, () => questions[0]),
    });
    const worth = (points: number) => aQuiz().ask('choice', points).build();
    expect([40, 41].map((n) => quizBody.safeParse(many(n)).success)).toEqual([true, false]);
    expect([3, 4, 40, 41].map((points) => quizBody.safeParse(worth(points)).success)).toEqual([
      false,
      true,
      true,
      false,
    ]);
  });

  it('keeps the tries and the clock she chose last, each inside its cap', () => {
    const holds = (options: object) => quizBody.safeParse({ ...aQuiz().build(), options }).success;
    expect([0, 1, 5, 6].map((tries) => holds({ tries, minutes: null }))).toEqual([
      false,
      true,
      true,
      false,
    ]);
    expect([0, 1, 180, 181].map((minutes) => holds({ tries: 2, minutes }))).toEqual([
      false,
      true,
      true,
      false,
    ]);
    expect(holds({ tries: 2 })).toBe(false);
  });
});
