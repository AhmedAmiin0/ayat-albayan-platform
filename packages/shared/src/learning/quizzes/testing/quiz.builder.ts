import type { QuizBody, QuizItem } from '../bank';
import type { QuestionKind, QuizQuestion } from '../questions';
import { aQuestion } from './question.builder';

const FOUR_POINTS = 16;

class QuizBuilder {
  private questions: QuizItem[] = [];

  ask(kind: QuestionKind, points = FOUR_POINTS): this {
    return this.askThis(aQuestion(kind), points);
  }

  askThis(question: QuizQuestion, points = FOUR_POINTS): this {
    this.questions = [...this.questions, { question, points }];
    return this;
  }

  build(): QuizBody {
    return { questions: this.questions, options: { tries: 2, minutes: null } };
  }
}

export const aQuiz = (): QuizBuilder => new QuizBuilder();
