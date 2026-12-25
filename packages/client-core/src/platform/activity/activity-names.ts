import { hrAnyPartOn, hrPartOn, type HrSwitches } from '@ab/settings';

type Asked = (values: HrSwitches) => boolean;
const staffFile: Asked = (values) => hrPartOn(values, 'staff_file');
const leaveLessons: Asked = (values) => hrPartOn(values, 'leave_lessons');

/** The names of `t.activity` that only the staff module writes, each with what offers it. */
const STAFF_NAMES: ReadonlyMap<string, Asked> = new Map([
  ['staff', staffFile],
  ['departments', staffFile],
  ['papers', staffFile],
  ['paper-kinds', staffFile],
  ['staffPapers', staffFile],
  ['myPapers', staffFile],
  ['paperKinds', staffFile],
  ['standIn', leaveLessons],
  // The switches and their values, which belong to every part.
  ['hr', hrAnyPartOn],
  ['hrConfig', hrAnyPartOn],
]);

/**
 * The names a filter of the activity log offers, in the order of the texts. While every part is
 * off the log is offered as it was before there was one (docs/81-hr.md §1); a line already
 * written still reads in words.
 */
export const offeredNames = (names: object, values: HrSwitches): string[] =>
  Object.keys(names).filter((name) => STAFF_NAMES.get(name)?.(values) ?? true);
