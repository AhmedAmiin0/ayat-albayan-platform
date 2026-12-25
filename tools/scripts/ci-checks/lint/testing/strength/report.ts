import { judge } from './judge.ts';
import type { Covered, Verdict } from './strength.types.ts';

const ORDER: readonly Verdict[] = ['fail', 'weak', 'ok'];

const TEXT: Readonly<Record<Verdict, string>> = {
  fail: 'new file below 90 / 80: add tests',
  weak: 'below 90 / 80 (was there before)',
  ok: 'ok',
};

/** The table for the run's summary page, the files to work on first. */
export function report(rows: readonly Covered[]): string[] {
  if (rows.length === 0) return ['No changed logic file.'];
  const sorted = rows.toSorted((a, b) => ORDER.indexOf(judge(a)) - ORDER.indexOf(judge(b)));
  return [
    '| File | Lines % | Branches % | |',
    '|---|---|---|---|',
    ...sorted.map((r) => `| ${r.file} | ${r.lines} | ${r.branches} | ${TEXT[judge(r)]} |`),
  ];
}
