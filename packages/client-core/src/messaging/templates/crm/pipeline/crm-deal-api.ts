import { crmDealRoutes as deals, crmPipelinesRoutes as pipelines } from '@ab/shared';
import type { Call } from '../../../../core/http';
import type { CrmDealCalls, CrmPipelinesCalls } from './crm-deal-api.types';

const defined = (ask: object): Record<string, unknown> =>
  Object.fromEntries(Object.entries(ask).filter(([, v]) => v !== undefined));

/** The deal routes (docs/77-crm-pipeline-plan Task 9) on one api client. */
export function crmDealCalls(call: Call): CrmDealCalls {
  return {
    board: (ask) => call({ route: deals.board, query: defined(ask) }),
    cards: (query) => call({ route: deals.cards, query }),
    ofChat: (conversation) => call({ route: deals.ofChat, query: { conversation } }),
    contacts: (q) => call({ route: deals.contacts, query: { q } }),
    create: (body) => call({ route: deals.create, body }),
    update: ({ id, body }) => call({ route: deals.update, params: { id }, body }),
    move: ({ id, body }) => call({ route: deals.move, params: { id }, body }),
    pipelines: () => call({ route: pipelines.list }),
  };
}

/** Managing pipelines and stages, and the stage source. */
export function crmPipelinesCalls(call: Call): CrmPipelinesCalls {
  return {
    create: (body) => call({ route: pipelines.create, body }),
    update: ({ id, body }) => call({ route: pipelines.update, params: { id }, body }),
    createStage: ({ id, body }) => call({ route: pipelines.createStage, params: { id }, body }),
    updateStage: ({ id, body }) => call({ route: pipelines.updateStage, params: { id }, body }),
    source: (body) => call({ route: pipelines.source, body }),
  };
}
