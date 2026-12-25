/** Where a new step goes: after a step (null: the very start), or first in a branch. */
export type InsertAt =
  | { kind: 'after'; key: string | null }
  | { kind: 'into'; key: string; branch: 'yes' | 'no' };
