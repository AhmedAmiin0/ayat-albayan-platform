import {
  crmInboxReadRoutes as reads,
  crmInboxWriteRoutes as writes,
  type CrmInboxPreviewRole,
} from '@ab/shared';
import type { Call } from '../../../../core/http';
import type { CrmInboxCalls } from './crm-inbox-api.types';

const asQuery = (as: CrmInboxPreviewRole | undefined) => (as === undefined ? {} : { as });

/** The gated inbox's routes (docs/77-crm-inbox-plan Task 5) on one api client. */
export function crmInboxCalls(call: Call): CrmInboxCalls {
  return {
    list: (query) => call({ route: reads.list, query }),
    team: () => call({ route: reads.team }),
    conversation: (thread) => call({ route: reads.conversation, params: { phone: thread } }),
    state: ({ id, as }) => call({ route: reads.state, params: { id }, query: asQuery(as) }),
    notes: ({ id, as }) => call({ route: reads.notes, params: { id }, query: asQuery(as) }),
    claim: (id) => call({ route: writes.claim, params: { id } }),
    assign: ({ id, profile_id }) =>
      call({ route: writes.assign, params: { id }, body: { profile_id } }),
    status: ({ id, change }) => call({ route: writes.status, params: { id }, body: change }),
    addNote: ({ id, body, mentions }) =>
      call({ route: writes.addNote, params: { id }, body: { body, mentions } }),
    read: (id) => call({ route: writes.read, params: { id } }),
    viewing: (id) => call({ route: writes.viewing, params: { id } }),
    availability: (body) => call({ route: writes.availability, body }),
  };
}
