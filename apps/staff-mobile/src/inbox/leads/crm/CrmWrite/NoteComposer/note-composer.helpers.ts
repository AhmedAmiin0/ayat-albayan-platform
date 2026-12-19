import type { CrmInboxPerson } from '@ab/shared';

/** «@name » after the text, a space before it when the text does not end in one. */
export const withMention = (text: string, person: CrmInboxPerson): string =>
  `${text}${text === '' || text.endsWith(' ') ? '' : ' '}@${person.name} `;

/** The people picked whose «@name» is still in the text, once each. */
export function mentionsIn(text: string, picked: readonly CrmInboxPerson[]): string[] {
  const kept = picked.filter((p) => text.includes(`@${p.name}`)).map((p) => p.id);
  return [...new Set(kept)];
}
