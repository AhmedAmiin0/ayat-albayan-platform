import type { CrmInboxPerson } from '@ab/shared';

/** A profile as the inbox names it; null for no one. */
export const personOf = (
  id: string | null,
  people: ReadonlyMap<string, string>,
): CrmInboxPerson | null => (id === null ? null : { id, name: people.get(id) ?? '' });
