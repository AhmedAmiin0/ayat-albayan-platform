import type { Covered, Verdict } from '../strength.types.ts';

const MIN = { lines: 90, branches: 80 };

/**
 * Rule 14's numbers. A new file must reach them. Of one that was there before only the changed
 * lines must: many files are still below (docs/57 §7.1), and that must not stop a small fix.
 */
export function judge(row: Covered): Verdict {
  const reached = row.lines >= MIN.lines && row.branches >= MIN.branches;
  const isTested = row.added ? reached : (row.touched ?? 100) >= MIN.lines;
  if (!isTested) return 'fail';
  return reached ? 'ok' : 'weak';
}
