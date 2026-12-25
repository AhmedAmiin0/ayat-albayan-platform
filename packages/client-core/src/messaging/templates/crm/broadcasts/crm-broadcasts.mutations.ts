import { crmContactsKeys } from '../contacts/crm-contacts.keys';
import { crmBroadcastsKeys as keys } from './crm-broadcasts.keys';
import type { CrmBroadcastsCalls, CrmBroadcastsMutations } from './crm-broadcasts-api.types';

type Keys = (readonly unknown[])[];
const campaign = (id: string): Keys => [keys.lists(), keys.one(id), keys.people(id)];

/** The writes of «الحملات» as useMutation options; each names what it makes stale. */
export function crmBroadcastsMutations(calls: CrmBroadcastsCalls): CrmBroadcastsMutations {
  return {
    create: { mutationFn: calls.create, staleKeys: () => [keys.lists()] },
    patch: { mutationFn: calls.patch, staleKeys: ({ id }) => [keys.lists(), keys.one(id)] },
    test: { mutationFn: calls.test, staleKeys: (id) => [keys.one(id)] },
    start: { mutationFn: calls.start, staleKeys: ({ id }) => campaign(id) },
    move: { mutationFn: calls.move, staleKeys: ({ id }) => campaign(id) },
    tag: { mutationFn: calls.tag, staleKeys: () => [crmContactsKeys.all()] },
  };
}
