import { standInRoutes } from '@ab/shared';
import type { Call } from '../../../core/http';
import { lessonActionCalls } from '../action-calls';
import { lessonMoveCalls } from '../move-calls';
import { leaveCancelBody, otherTimeBody, standInBody } from './decision-bodies';
import { lessonDecisionKeys as staleKeys } from './stand-in-live';
import type { LeaveLessonMutations } from './stand-in.types';

export function leaveLessonMutations(call: Call): LeaveLessonMutations {
  const { reschedule } = lessonMoveCalls(call);
  const { cancel } = lessonActionCalls(call);
  return {
    stand_in: {
      mutationFn: (ask) => reschedule({ id: ask.lesson.id }, standInBody(ask)),
      staleKeys,
    },
    move: {
      mutationFn: (ask) => reschedule({ id: ask.lesson.id }, otherTimeBody(ask)),
      staleKeys,
    },
    cancel: {
      mutationFn: (ask) => cancel({ id: ask.lesson.id }, leaveCancelBody(ask)),
      staleKeys,
    },
    keep: {
      mutationFn: ({ lesson, timeOffId }) =>
        call({
          route: standInRoutes.keep,
          params: { id: lesson.id },
          body: { time_off_id: timeOffId },
        }),
      staleKeys,
    },
  };
}
