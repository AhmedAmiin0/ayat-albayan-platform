import type { RouteResult } from '@ab/core';
import type { teacherLessonRoutes } from '@ab/schedule';
import type { RequestAnswerInput, TeacherLessonProblem } from '../../../teaching/lessons';
import type { ChannelCardActions } from '../channel-cards';

/** What a TanStack mutation of one answer gives the card actions. */
export interface AnswerMutation {
  mutate: (input: RequestAnswerInput) => void;
  isPending: boolean;
  variables: RequestAnswerInput | undefined;
  error: unknown;
}

export interface CardAnswers {
  cards: ChannelCardActions;
  /** The last refusal, for the screen to say in its words. */
  problem: TeacherLessonProblem | null;
}

interface AnswerOptions {
  mutationFn: (
    input: RequestAnswerInput,
  ) => Promise<RouteResult<typeof teacherLessonRoutes.cancel>>;
  onSettled: () => Promise<void>;
  onSuccess: () => Promise<unknown>;
}

export interface RequestAnswerOptions {
  accept: AnswerOptions;
  decline: AnswerOptions;
}
