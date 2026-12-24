import type { RowsDigest, TableDigest } from '../dump-text/index.ts';
import type { Counted, Difference, Pair } from './compare.types.ts';
import { ofTable } from './names/index.ts';

const COUNTER = 'sequence ';
// start.sh compares these two with the migrations and with the sign-in server instead.
const LEFT_OUT = new Set(['auth.schema_migrations', 'supabase_migrations.schema_migrations']);

export const isCounter = (name: string): boolean => name.startsWith(COUNTER);

/** The names of the tables and counters that count, in the order of the text. */
export const comparedNames = (digest: RowsDigest): string[] =>
  Object.keys(digest).filter((name) => !LEFT_OUT.has(name));

/**
 * The log is public: a number near the size of the table, or near a part of it, would tell how
 * large the table is. One row, or few against all of the copy, tell nothing.
 */
function amount(copy: number, target: number): string {
  const difference = Math.abs(copy - target);
  if (Math.min(copy, target) === 0) return 'all';
  return difference === 1 || difference * 10 <= copy ? String(difference) : 'many';
}

function rowsFault(copy: TableDigest, target: TableDigest): string {
  if (copy.columns !== target.columns) return 'other columns';
  if (copy.rows === target.rows) return 'as many rows, but not the same ones';
  const what = copy.rows > target.rows ? 'rows missing' : 'rows too many';
  return `${what}: ${amount(copy.rows, target.rows)}`;
}

function faultOf(name: string, { copy, target }: Pair<TableDigest | undefined>): string | null {
  if (copy === undefined) return 'only in the restored database';
  if (target === undefined) return 'missing';
  if (copy.rows === target.rows && copy.print === target.print) return null;
  return isCounter(name) ? 'another number' : rowsFault(copy, target);
}

const toldAs = (name: string, fault: string): Difference =>
  isCounter(name)
    ? { kind: 'counters', subject: ofTable('counter', name.slice(COUNTER.length)), fault }
    : { kind: 'rows', subject: ofTable('table', name), fault };

/** What a newer sign-in server has besides the tables of the copy, as long as nobody used it. */
const emptyInAuth = ({ copy, target }: Pair<RowsDigest>): string[] =>
  comparedNames(target).filter(
    (name) =>
      copy[name] === undefined &&
      target[name]?.rows === 0 &&
      name.replace(COUNTER, '').startsWith('auth.'),
  );

export const newInAuth = (pair: Pair<RowsDigest>): Counted[] =>
  emptyInAuth(pair).map((name) => ({
    type: isCounter(name) ? 'counter' : 'empty table',
    fault: 'extra',
  }));

export function compareRows({ copy, target }: Pair<RowsDigest>): Difference[] {
  const names = new Set([...comparedNames(copy), ...comparedNames(target)]);
  for (const name of emptyInAuth({ copy, target })) names.delete(name);
  return [...names].flatMap((name) => {
    const fault = faultOf(name, { copy: copy[name], target: target[name] });
    return fault === null ? [] : [toldAs(name, fault)];
  });
}
