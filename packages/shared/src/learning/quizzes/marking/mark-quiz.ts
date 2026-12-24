import type { QuizBody } from '../bank';
import { markAnswer } from './mark-answer';
import type { AnswersByNo, QuestionMarks } from './marking.types';
import type { QuizSum, TextMark } from './text-mark.schemas';

export const markQuiz = (body: QuizBody, answers: AnswersByNo, seed: number): QuestionMarks =>
  body.questions.map((item, i) => markAnswer(item, answers[i + 1] ?? null, { seed, no: i + 1 }));

const PARTS: Readonly<Record<TextMark, number>> = { right: 1, partly: 0.5, wrong: 0 };

export const textPoints = (points: number, mark: TextMark): number =>
  Math.floor(points * PARTS[mark]);

const total = (points: readonly number[]): number => points.reduce((sum, one) => sum + one, 0);

export const quizSum = ({ questions }: QuizBody, marks: QuestionMarks): QuizSum => ({
  points: total(questions.map(({ points }, i) => Math.min(points, marks[i] ?? 0))),
  out_of: total(questions.map(({ points }) => points)),
  waiting: questions.filter((_, i) => marks[i] === null).length,
});
