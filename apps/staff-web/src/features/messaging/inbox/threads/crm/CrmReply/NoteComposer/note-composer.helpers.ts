import type { CrmInboxPerson } from '@ab/shared';

/** The picked people whose @name is still in the text: a deleted mention bells nobody. */
export const mentionsIn = (text: string, picked: readonly CrmInboxPerson[]): string[] => [
  ...new Set(picked.filter((p) => text.includes(`@${p.name}`)).map((p) => p.id)),
];
