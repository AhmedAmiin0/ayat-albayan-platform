import { lessonRatingRoutes } from '@ab/shared';
import { type Call } from '../../../core/http';
import type { LessonRatingCalls } from './lesson-rating-api.types';

/** The guardian's rating request from a chat; the answer is parsed strictly. */
export function lessonRatingCalls(call: Call): LessonRatingCalls {
  return {
    send: (params, body) => call({ route: lessonRatingRoutes.send, params, body }),
  };
}
