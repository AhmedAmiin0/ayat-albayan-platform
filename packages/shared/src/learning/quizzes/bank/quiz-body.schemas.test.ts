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
    const many = (n: number) => ({ questions: Array.from({ length: n }, () => questions[0]) });
    const worth = (points: number) => aQuiz().ask('choice', points).build();
    expect([40, 41].map((n) => quizBody.safeParse(many(n)).success)).toEqual([true, false]);
    expect([3, 4, 40, 41].map((points) => quizBody.safeParse(worth(points)).success)).toEqual([
      false,
      true,
      true,
      false,
    ]);
  });
});
