import type { RunState } from '@ab/shared';

const all = ['crm', 'automations'] as const;

/** THE key factory of the automations section: the list, each one, its log, a contact's runs. */
export const automationsKeys = {
  all: (): readonly unknown[] => all,
  list: (): readonly unknown[] => [...all, 'list'],
  one: (id: string): readonly unknown[] => [...all, 'one', id],
  runs: (id: string, state: RunState | null): readonly unknown[] => [...all, 'runs', id, state],
  contact: (contactId: string): readonly unknown[] => [...all, 'contact', contactId],
};
