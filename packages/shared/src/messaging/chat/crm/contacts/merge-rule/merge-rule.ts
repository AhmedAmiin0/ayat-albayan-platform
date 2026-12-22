import type { CrmContactLinkIds } from '../contracts';
import type { CrmMergeRefusal } from './merge-rule.types';

// docs/77 «Merging»: two guardians are two families and two teachers two people, never
// duplicates. Two leads may merge (the kept contact keeps its own lead link).
const REFUSALS: readonly (readonly [keyof CrmContactLinkIds, CrmMergeRefusal])[] = [
  ['guardian_id', 'two_guardians'],
  ['teacher_id', 'two_teachers'],
];

export function mergeRefusal(
  kept: CrmContactLinkIds,
  merged: CrmContactLinkIds,
): CrmMergeRefusal | null {
  const both = REFUSALS.find(([link]) => kept[link] !== null && merged[link] !== null);
  return both?.[1] ?? null;
}
