import type { CrmContactListFilter } from './crm-contacts-api.types';

const all = ['crm', 'contacts'] as const;
const people = [...all, 'people'] as const;
const details = [...people, 'detail'] as const;

/**
 * THE key factory of the contacts section. A person's reads sit under [..., 'people'], so one
 * event refreshes the page and every list at once, and every contact page under one details
 * root, which an owner, chat status or note event refreshes without knowing the contact; tags,
 * fields, views and the people who may own a contact (owners) have their own roots, and an
 * import its own (its rows are personal data and only the importer reads them).
 */
export const crmContactsKeys = {
  all: (): readonly unknown[] => all,
  lists: (): readonly unknown[] => [...people, 'list'],
  list: (filter: CrmContactListFilter): readonly unknown[] => [...people, 'list', filter],
  counts: (): readonly unknown[] => [...people, 'counts'],
  owners: (): readonly unknown[] => [...all, 'owners'],
  details: (): readonly unknown[] => details,
  one: (id: string): readonly unknown[] => [...details, id],
  tags: (): readonly unknown[] => [...all, 'tags'],
  fields: (): readonly unknown[] => [...all, 'fields'],
  views: (): readonly unknown[] => [...all, 'views'],
  imports: (): readonly unknown[] => [...all, 'imports'],
  import: (id: string): readonly unknown[] => [...all, 'imports', id],
};
