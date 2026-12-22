import { crmPipelineRoutes as routes } from '@ab/shared';
import type { Call } from '../../../../core/http';
import type { CrmPipelineCalls } from './crm-pipeline-api.types';

/** The pipeline's routes (docs/77-crm-pipeline-plan Task 5) on one api client. */
export function crmPipelineCalls(call: Call): CrmPipelineCalls {
  return {
    board: (owner) => call({ route: routes.board, query: owner === undefined ? {} : { owner } }),
    cards: (query) => call({ route: routes.cards, query }),
    move: ({ id, body }) => call({ route: routes.move, params: { id }, body }),
  };
}
