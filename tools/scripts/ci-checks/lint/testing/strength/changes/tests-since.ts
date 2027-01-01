import { Branch } from './branch.ts';
import { changedLines } from './changed-lines.ts';
import { isMoved, isTest } from './changed-since.ts';
import type { Entry } from '../strength.types.ts';

/** The tests the branch writes: new ones, and those with more changed than paths or comments. */
export function testsSince(base: string, cwd = process.cwd()): string[] {
  const branch = new Branch(base, cwd);
  const isWritten = (entry: Entry): boolean =>
    !isMoved(entry) || changedLines(branch.compare(entry)).length > 0;
  return branch.entries
    .filter((entry) => isTest(entry) && isWritten(entry))
    .flatMap(({ file }) => (file === null ? [] : [file]));
}
