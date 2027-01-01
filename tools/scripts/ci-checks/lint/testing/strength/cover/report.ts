import { judge } from './judge.ts';
import type { Covered, Verdict } from '../strength.types.ts';

const ORDER: readonly Verdict[] = ['fail', 'weak', 'ok'];

const TEXT: Readonly<Record<Verdict, string>> = {
  fail: 'add tests',
  weak: 'the rest is below 90 / 80',
  ok: 'ok',
};

/** The share of the changed lines, or why the whole file counts. */
const changedShare = ({ added, touched }: Covered): string =>
  String(touched ?? (added ? 'new' : 'its tests'));

const line = (row: Covered): string =>
  `| ${row.file} | ${changedShare(row)} | ${row.lines} | ${row.branches} | ${TEXT[judge(row)]} |`;

/** The table for the run's summary page, the files to work on first. */
export function report(rows: readonly Covered[]): string[] {
  if (rows.length === 0) return ['No changed logic file.'];
  const sorted = rows.toSorted((a, b) => ORDER.indexOf(judge(a)) - ORDER.indexOf(judge(b)));
  return [
    '| File | Changed lines % | All lines % | Branches % | |',
    '|---|---|---|---|---|',
    ...sorted.map(line),
  ];
}
