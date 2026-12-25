import { automationsKeys as keys } from './automations.keys';
import type { AutomationsCalls, AutomationsMutations } from './automations-api.types';

type Keys = (readonly unknown[])[];
const touched = (id: string): Keys => [keys.list(), keys.one(id)];

/** The writes of the automations section as useMutation options; each names what it makes stale. */
export function automationsMutations(calls: AutomationsCalls): AutomationsMutations {
  return {
    create: { mutationFn: calls.create, staleKeys: () => [keys.list()] },
    save: { mutationFn: calls.save, staleKeys: ({ id }) => touched(id) },
    publish: { mutationFn: calls.publish, staleKeys: ({ id }) => touched(id) },
    setState: { mutationFn: calls.setState, staleKeys: ({ id }) => touched(id) },
    test: { mutationFn: calls.test, staleKeys: ({ id }) => [keys.runs(id, null)] },
    contactStop: {
      mutationFn: calls.contactStop,
      staleKeys: (contactId) => [keys.contact(contactId)],
    },
  };
}
