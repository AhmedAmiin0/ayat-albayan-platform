// What each refused kind breaks for the API copies still on the old code during the roll, and the
// expand/contract way to make the same change (docs/09 «Migrations and the rolling deploy»).
const TAG = 'guard:expand-only';
const HEADER = '-- contract: <why>, code stopped using it in #<PR>';
const LATER = `or, once no running code uses it, head the file ${HEADER}`;

const WHY = {
  'drop table': [
    'the copies still on the old code read and write this table',
    'remove its use from the code and deploy that; drop the table in a later release',
  ],
  'drop column': [
    'old copies still select or write this column, and PostgREST refuses a column that is gone',
    'stop reading and writing it, deploy, then drop it in a later release',
  ],
  rename: [
    'old copies still use the old name',
    'add the new name beside the old one (a column kept in step, a new function or view), ' +
      'move the code over, then drop the old name in a later release',
  ],
  retype: [
    'old copies still send and parse the old type, and the rewrite locks the table',
    'add a column of the new type, backfill it, move the code over, ' +
      'then drop the old column in a later release',
  ],
  'set not null': [
    'old copies insert rows without this column, and those inserts fail',
    'give it a default (or backfill it) now; set not null in a later release, ' +
      'once every running copy writes it',
  ],
  'not null column': [
    'old copies insert rows without the new column, and those inserts fail',
    'give it a default, or add it nullable and set not null in a later release',
  ],
  'drop view': [
    'old copies still select from this view',
    'create or replace it in this file keeping its columns, or drop it in a later release',
  ],
  'drop function': [
    'old copies still call this signature',
    'create the same argument types again in this file (a replace), or add the new signature ' +
      'beside it, move the code over and drop the old one in a later release',
  ],
  'drop type': [
    'old copies, and the columns and functions that use it, still need this type',
    'create it again in this file, or add the new type beside it, move over and drop it later',
  ],
  'drop schema': [
    'it removes every object in the schema with it',
    'drop its objects one by one, each in the release after the code stopped using it',
  ],
  truncate: [
    'it empties a table the old copies still read',
    'delete only the rows that must go (delete … where …)',
  ],
  cascade: [
    'it also drops whatever depends on the object (views, triggers, defaults) without naming it',
    'drop the dependents by name first, then drop without cascade',
  ],
};

const error = (file) => (f) =>
  `::error file=${file},line=${f.line}::${TAG}: ${f.kind} at ${file}:${f.line}: ${f.text}` +
  ` | breaks: ${WHY[f.kind][0]} | fix: ${WHY[f.kind][1]}, ${LATER}`;

const OUTPUT = {
  clean: () => [],
  waived: (file, v) => [
    `::notice file=${file}::${TAG}: contract step in ${file}: ${v.reason}`,
    ...v.found.map((f) => `  waived ${file}:${f.line} ${f.kind}: ${f.text}`),
  ],
  'no-pr': (file, v) => [
    `::error file=${file}::${TAG}: the contract header of ${file} needs a reason and the PR` +
      ` number, like ${HEADER}, so it waives nothing`,
    ...v.found.map(error(file)),
  ],
  failed: (file, v) => v.found.map(error(file)),
};

/** The lines to print for one file's verdict (GitHub annotations: the PR shows them inline). */
export const reportLines = (file, v) => OUTPUT[v.state](file, v);
