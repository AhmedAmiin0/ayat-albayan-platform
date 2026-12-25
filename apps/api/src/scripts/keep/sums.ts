import { createHash } from 'node:crypto';
import { unexpected } from './keep.error';
import { KeyCell, Parts } from './keep.schemas';
import type { CompareInput, Comparison, KeepRow, KeptPlace, SumsByName } from './keep.types';

/** The order of an object's keys means nothing, so it must not change the sum. */
function inOrder(_key: string, value: unknown): unknown {
  const parts = Parts.safeParse(value);
  if (!parts.success) return value;
  return Object.fromEntries(Object.entries(parts.data).sort(([a], [b]) => (a < b ? -1 : 1)));
}

export const sumOf = (value: unknown): string =>
  createHash('sha256').update(JSON.stringify(value, inOrder)).digest('hex');

/** Many small records as one. */
export const joined = (all: readonly SumsByName[]): SumsByName =>
  Object.fromEntries(all.flatMap((sums) => Object.entries(sums)));

/** One sum for each entry, named `<place>/<entry>`. */
export const sumsOf = (place: string, entries: KeepRow): SumsByName =>
  Object.fromEntries(Object.entries(entries).map(([name, v]) => [`${place}/${name}`, sumOf(v)]));

/** One sum for each cell of a place, named `<place>/<key>/<column>`. */
export function sumsOfRows({ place, key, read }: KeptPlace, rows: readonly KeepRow[]): SumsByName {
  const keyOf = (row: KeepRow, column: string) => {
    const cell = KeyCell.safeParse(row[column]);
    if (!cell.success) throw unexpected(place);
    return cell.data;
  };
  const cellOf = (row: KeepRow, column: string) => {
    const cell = row[column];
    if (cell === undefined) throw unexpected(place);
    return [column, cell] as const;
  };
  const ofRow = (row: KeepRow): SumsByName => {
    const name = [place, ...key.map((column) => keyOf(row, column))].join('/');
    return sumsOf(name, Object.fromEntries(read.map((column) => cellOf(row, column))));
  };
  return joined(rows.map(ofRow));
}

const missingIn = (names: string[], sums: SumsByName): string[] =>
  names.filter((name) => !Object.hasOwn(sums, name));

/** What differs, by name only. */
export function difference({ before, now }: CompareInput): Comparison {
  const [old, own] = [Object.keys(before), Object.keys(now)];
  const changed = old.filter((name) => Object.hasOwn(now, name) && now[name] !== before[name]);
  const lines = [
    ...changed.map((name) => `changed ${name}`),
    ...missingIn(old, now).map((name) => `gone ${name}`),
    ...missingIn(own, before).map((name) => `new ${name}`),
  ];
  const same = lines.length === 0;
  return { same, lines: same ? [`same: ${String(own.length)} checked`] : lines };
}
