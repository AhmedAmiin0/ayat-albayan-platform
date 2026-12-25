/** The names of `t.activity` that only the staff module writes: items and groups of actions. */
const STAFF_NAMES: ReadonlySet<string> = new Set([
  'staff',
  'departments',
  'hr',
  'papers',
  'paper-kinds',
  'staffPapers',
  'myPapers',
  'paperKinds',
]);

/**
 * The names a filter of the activity log offers, in the order of the texts. While the staff file
 * is off the log is offered as it was before there was one (docs/81-hr.md §1); a line already
 * written still reads in words.
 */
export const offeredNames = (names: object, staffFile: boolean): string[] =>
  Object.keys(names).filter((name) => staffFile || !STAFF_NAMES.has(name));
