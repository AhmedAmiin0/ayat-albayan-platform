import { z } from 'zod';
import type { QuizBody } from '../bank';
import { totalOf } from '../points';
import { markAnswer } from './mark-answer';
import type { AnswersByNo, GivenPoints, QuestionMarks } from './marking.types';
import { textMark, type QuizSum, type TextMark } from './text-mark.schemas';

/** `given` counts only where a person has to read: the rules mark all other questions. */
export const markQuiz = (
  body: QuizBody,
  answers: AnswersByNo,
  given: GivenPoints = {},
): QuestionMarks =>
  body.questions.map((item, i) => markAnswer(item, answers[i + 1] ?? null) ?? given[i + 1] ?? null);

const PARTS = z.record(textMark, z.number()).readonly().decode({ right: 1, partly: 0.5, wrong: 0 });

export const textPoints = (points: number, mark: TextMark): number =>
  Math.floor(points * PARTS[mark]);

export const quizSum = ({ questions }: QuizBody, marks: QuestionMarks): QuizSum => ({
  points: totalOf(questions.map(({ points }, i) => Math.min(points, marks[i] ?? 0))),
  out_of: totalOf(questions.map(({ points }) => points)),
  waiting: questions.filter((_, i) => marks[i] === null).length,
});
