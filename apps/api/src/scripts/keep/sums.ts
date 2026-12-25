import { createHash } from 'node:crypto';
import { KeyCell, Parts } from './keep.schemas';
import type { CompareInput, Comparison, KeepRow, KeptTable, SumsByName } from './keep.types';

/** The order of an object's keys means nothing, so it must not change the sum. */
function inOrder(_key: string, value: unknown): unknown {
  const parts = Parts.safeParse(value);
  if (!parts.success) return value;
  return Object.fromEntries(Object.entries(parts.data).sort(([a], [b]) => (a < b ? -1 : 1)));
}

const sumOf = (value: unknown): string =>
  createHash('sha256').update(JSON.stringify(value, inOrder)).digest('hex');

/** Many small records as one. */
export const joined = (all: readonly SumsByName[]): SumsByName =>
  Object.fromEntries(all.flatMap((sums) => Object.entries(sums)));

/** One sum for each entry, named `<place>/<entry>`. */
export const sumsOf = (place: string, entries: KeepRow): SumsByName =>
  Object.fromEntries(Object.entries(entries).map(([name, v]) => [`${place}/${name}`, sumOf(v)]));

/** One sum for each cell of a table, named `<table>/<key>/<column>`. */
export function sumsOfRows({ table, key, read }: KeptTable, rows: readonly KeepRow[]): SumsByName {
  const ofRow = (row: KeepRow): SumsByName => {
    const place = [table, ...key.map((column) => KeyCell.parse(row[column]))].join('/');
    return sumsOf(place, Object.fromEntries(read.map((column) => [column, row[column] ?? null])));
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
