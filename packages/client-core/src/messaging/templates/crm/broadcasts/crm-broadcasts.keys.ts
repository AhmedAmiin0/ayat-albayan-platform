import type { BroadcastListFilter } from './crm-broadcasts-api.types';

const all = ['crm', 'broadcasts'] as const;
const lists = [...all, 'list'] as const;

/**
 * THE key factory of «الحملات»: every read under one root, the lists under one, and a
 * campaign's own reads (its detail, review and people) under its id, so one event names them.
 */
export const crmBroadcastsKeys = {
  all: (): readonly unknown[] => all,
  lists: (): readonly unknown[] => lists,
  list: (filter: BroadcastListFilter): readonly unknown[] => [...lists, filter],
  one: (id: string): readonly unknown[] => [...all, 'one', id],
  preview: (id: string): readonly unknown[] => [...all, 'one', id, 'preview'],
  people: (id: string): readonly unknown[] => [...all, 'people', id],
  peopleBy: (id: string, outcome: string | null): readonly unknown[] => [
    ...all,
    'people',
    id,
    outcome,
  ],
  templates: (): readonly unknown[] => [...all, 'templates'],
};
