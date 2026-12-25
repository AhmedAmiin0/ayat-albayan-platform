import type { Covered, Verdict } from './strength.types.ts';

const MIN = { lines: 90, branches: 80 };

/**
 * Rule 14's numbers. A new file must reach them. One that was there before is only named: many
 * repositories are still below (docs/57 §7.1), and a small fix to one must not be stopped by that.
 */
export function judge(row: Covered): Verdict {
  if (row.lines >= MIN.lines && row.branches >= MIN.branches) return 'ok';
  return row.added ? 'fail' : 'weak';
}
