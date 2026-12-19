import { crmInboxKeys } from './crm-inbox.keys';
import type { CrmInboxCalls, CrmInboxMutations, CrmInboxTarget } from './crm-inbox-api.types';

/** An owner or status change moves the chat between tabs, counts and the team strip. */
const moved = ({ id }: CrmInboxTarget) => [
  crmInboxKeys.lists(),
  crmInboxKeys.team(),
  crmInboxKeys.chat(id),
];

/**
 * The inbox writes as useMutation options; each names what it makes stale. A preview never
 * writes (the API refuses it), so no preview key is here.
 */
export function crmInboxMutations(calls: CrmInboxCalls): CrmInboxMutations {
  const claim: CrmInboxMutations['claim'] = {
    mutationFn: ({ id }) => calls.claim(id),
    staleKeys: moved,
  };
  const assign: CrmInboxMutations['assign'] = {
    mutationFn: (input) => calls.assign(input),
    staleKeys: moved,
  };
  const status: CrmInboxMutations['status'] = {
    mutationFn: (input) => calls.status(input),
    staleKeys: moved,
  };
  const addNote: CrmInboxMutations['addNote'] = {
    mutationFn: (input) => calls.addNote(input),
    staleKeys: ({ id }) => [crmInboxKeys.notes(id)],
  };
  const read: CrmInboxMutations['read'] = {
    mutationFn: ({ id }) => calls.read(id),
    staleKeys: () => [crmInboxKeys.lists()],
  };
  const viewing: CrmInboxMutations['viewing'] = {
    mutationFn: ({ id }) => calls.viewing(id),
    staleKeys: () => [],
  };
  const availability: CrmInboxMutations['availability'] = {
    mutationFn: (body) => calls.availability(body),
    staleKeys: () => [crmInboxKeys.team()],
  };
  return { claim, assign, status, addNote, read, viewing, availability };
}
