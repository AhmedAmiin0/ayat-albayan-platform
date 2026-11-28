import { lessonProposeRoutes } from '@ab/schedule';
import type { Call } from '../../../core/http';
import type { TeacherProposalCalls } from './proposal-calls.types';

/** The teacher's proposal of another time; the answer is parsed strictly. */
export function teacherProposalCalls(call: Call): TeacherProposalCalls {
  return {
    propose: (params, body) => call({ route: lessonProposeRoutes.propose, params, body }),
  };
}
