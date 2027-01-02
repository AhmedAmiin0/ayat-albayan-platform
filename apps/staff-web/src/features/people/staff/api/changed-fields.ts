/**
 * The fields of `next` that differ from what is stored. A form sends these alone, so two people
 * who save different fields of one row never undo each other.
 */
export function changedFields(next: object, stored: object): Record<string, unknown> {
  const before = new Map(Object.entries(stored).map(([key, v]) => [key, JSON.stringify(v)]));
  const changed = Object.entries(next).filter(([key, v]) => before.get(key) !== JSON.stringify(v));
  return Object.fromEntries(changed);
}
