import { lessonProposalRoutes } from '@ab/schedule';
import { type Call } from '../../../core/http';
import type { ProposalDecisionCalls } from './proposal-calls.types';

/** Pending proposals, approve and reject for staff; answers parsed strictly. */
export function proposalDecisionCalls(call: Call): ProposalDecisionCalls {
  return {
    pending: () => call({ route: lessonProposalRoutes.pending }),
    approve: (params, body) => call({ route: lessonProposalRoutes.approve, params, body }),
    reject: (params, body) => call({ route: lessonProposalRoutes.reject, params, body }),
  };
}
